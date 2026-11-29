"""Ingesta reanudable de telemetría GPS desde la API de Millennium Tracker.

Uso:
    .venv/bin/python scripts/ingesta_gps.py --mode sample
    .venv/bin/python scripts/ingesta_gps.py --mode full
"""

from __future__ import annotations

import argparse
import gzip
import json
import os
import re
import shutil
import threading
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

import numpy as np
import pandas as pd
import requests
from dotenv import load_dotenv
from tqdm import tqdm

EXCEL_PATH = Path("data/raw/millennium-cuotas-y-pagos-1nov.xlsx")
GPS_RAW_DIR = Path("data/raw/gps")
DAYS_PER_CHUNK = 7


def load_config() -> dict:
    """Carga configuración y credenciales desde .env sin exponer secretos."""
    load_dotenv()
    token = os.getenv("MILLENNIUM_API_KEY", "").strip()
    if not token:
        raise RuntimeError("MILLENNIUM_API_KEY no está definida en .env.")
    return {
        "base_url": os.getenv(
            "MILLENNIUM_API_BASE",
            "https://millenniumtracker.com/api/integrations/v1",
        ).rstrip("/"),
        "token": token,
        "start": pd.Timestamp(os.getenv("GPS_START_DATE", "2026-09-01T00:00:00-05:00")),
        "end": pd.Timestamp(os.getenv("GPS_END_DATE", "2026-11-01T00:00:00-05:00")),
        "pause": float(os.getenv("API_PAUSE_SECONDS", "0.35")),
    }


def extract_unit_codes(excel_path: Path) -> list[str]:
    """Extrae códigos de unidad válidos (6 letras + 4 dígitos) del Excel."""
    df = pd.read_excel(excel_path, sheet_name="Cuotas y pagos", dtype=str)
    col = next(
        c for c in df.columns if str(c).strip().casefold() == "código de unidad (api)"
    )
    vals = df[col].dropna().str.strip().str.upper()
    codes = sorted({v for v in vals if re.fullmatch(r"[A-Z]{6}[0-9]{4}", v)})
    if not codes:
        raise RuntimeError("No se encontraron códigos de unidad válidos en el Excel.")
    return codes


def build_ranges(start: pd.Timestamp, end: pd.Timestamp, days: int) -> list[tuple[pd.Timestamp, pd.Timestamp]]:
    """Genera intervalos semanales [a, b) cubriendo todo el rango."""
    ranges = []
    a = start
    while a < end:
        b = min(a + pd.Timedelta(days=days), end)
        ranges.append((a, b))
        a = b
    return ranges


def path_for(code: str, a: pd.Timestamp, b: pd.Timestamp) -> Path:
    """Ruta destino comprimida por unidad y ventana semanal."""
    return GPS_RAW_DIR / code / f"{a:%Y%m%d}_{b:%Y%m%d}.json.gz"


def save_gz(data: dict, dest: Path) -> None:
    """Guarda JSON comprimido de forma atómica."""
    dest.parent.mkdir(parents=True, exist_ok=True)
    tmp = dest.with_suffix(".tmp")
    with gzip.open(tmp, "wt", encoding="utf-8", compresslevel=5) as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
    tmp.replace(dest)


def load_gz(path: Path) -> dict:
    """Lee un archivo JSON comprimido con gzip."""
    with gzip.open(path, "rt", encoding="utf-8") as f:
        return json.load(f)


def query_api(
    session: requests.Session,
    base_url: str,
    code: str,
    a: pd.Timestamp,
    b: pd.Timestamp,
    pause: float,
    page: int = 1,
) -> tuple[dict, int]:
    """Consulta la API respetando reintentos, rate-limit y cobertura temporal."""
    last = b - pd.Timedelta(seconds=1)
    for attempt in range(6):
        time.sleep(pause)
        try:
            r = session.get(
                f"{base_url}/code/{code}",
                params={
                    "from": a.isoformat(),
                    "to": last.isoformat(),
                    "limit": 2000,
                    "page": page,
                },
                timeout=(20, 240),
            )
        except (requests.Timeout, requests.ConnectionError):
            time.sleep(2**attempt)
            continue

        if r.status_code == 429:
            try:
                wait = float(r.headers.get("Retry-After", 60))
            except ValueError:
                wait = 60.0
            time.sleep(max(wait, 1.0))
            continue

        if r.status_code in (500, 502, 503, 504):
            time.sleep(2**attempt)
            continue

        if not r.ok:
            raise RuntimeError(f"HTTP {r.status_code}: {r.text[:250]}")

        d = r.json()
        if not d.get("ok"):
            raise RuntimeError("Respuesta de API con ok=False")

        if pd.Timestamp(d["desde"]) > a or pd.Timestamp(d["hasta"]) < last:
            raise RuntimeError("Cobertura recortada por el servidor: revisar permisos")

        return d, len(r.content)

    raise RuntimeError("Reintentos agotados contra la API")


def fetch_unit_range(
    session: requests.Session,
    base_url: str,
    code: str,
    a: pd.Timestamp,
    b: pd.Timestamp,
    pause: float,
) -> tuple[dict, int]:
    """Descarga historial y todas las páginas de eventos para una unidad y rango."""
    d, size = query_api(session, base_url, code, a, b, pause, page=1)
    ev = d["eventos"]
    items = list(ev.get("items", []))
    page = 1
    while ev.get("hasMore", False):
        page += 1
        extra, n = query_api(session, base_url, code, a, b, pause, page=page)
        size += n
        ev = extra["eventos"]
        if not ev.get("items"):
            raise RuntimeError("Paginación inconsistente en eventos")
        items.extend(ev["items"])

    d["eventos"]["items"] = items
    d["eventos"]["count"] = len(items)
    d["eventos"]["hasMore"] = False
    return d, size


def run_sample(cfg: dict, session: requests.Session, codes: list[str], ranges: list) -> None:
    """Descarga una muestra de 5 unidades x 2 rangos para estimar volumen y validar esquema."""
    sample_codes = [
        codes[i] for i in sorted(set(np.linspace(0, len(codes) - 1, min(5, len(codes)), dtype=int)))
    ]
    sample_ranges = [ranges[i] for i in sorted({0, len(ranges) // 2})]

    measures = []
    for code in sample_codes:
        for a, b in sample_ranges:
            p = path_for(code, a, b)
            if p.exists():
                d = load_gz(p)
                size = p.stat().st_size
            else:
                d, size = fetch_unit_range(session, cfg["base_url"], code, a, b, cfg["pause"])
                save_gz(d, p)

            days = (b - a).total_seconds() / 86400.0
            puntos = sum(len(t.get("positions") or []) for t in d["historial"]["items"])
            eventos = len(d["eventos"].get("items") or [])
            measures.append(
                {
                    "codigo": code,
                    "desde": a.strftime("%Y-%m-%d"),
                    "dias": days,
                    "gzip_kb": round(p.stat().st_size / 1024, 1),
                    "puntos": puntos,
                    "eventos": eventos,
                    "transfer_kb": round((size or 0) / 1024, 1),
                }
            )

    df_m = pd.DataFrame(measures)
    print("\n=== MUESTRA DE INGESTA ===")
    print(df_m.to_string(index=False))

    total_days = (cfg["end"] - cfg["start"]).days
    scale = len(codes) * total_days / df_m["dias"].sum()
    print(f"\nUnidades totales: {len(codes)} | Rango total: {total_days} días")
    print(f"GZIP total estimado: {df_m['gzip_kb'].sum() * scale / 1e6:.2f} GB")
    print(f"Puntos totales estimados: {df_m['puntos'].sum() * scale:,.0f}")
    print(f"Espacio libre en disco: {shutil.disk_usage('.').free / 1e9:.2f} GB")


def run_full(cfg: dict, session: requests.Session, codes: list[str], ranges: list, workers: int = 16) -> None:
    """Descarga masiva reanudable con concurrencia controlada y rate-limit global."""
    GPS_RAW_DIR.mkdir(parents=True, exist_ok=True)
    errors = []
    err_path = GPS_RAW_DIR / "errores_ingesta.csv"
    rate_lock = threading.Lock()
    last_req_ts = [0.0]

    def _task(code: str, a: pd.Timestamp, b: pd.Timestamp) -> None:
        p = path_for(code, a, b)
        if p.exists():
            return
        if shutil.disk_usage(".").free < 2 * 1024**3:
            raise RuntimeError("Menos de 2 GiB libres en disco; descarga detenida.")
        with rate_lock:
            elapsed = time.monotonic() - last_req_ts[0]
            if elapsed < cfg["pause"]:
                time.sleep(cfg["pause"] - elapsed)
            last_req_ts[0] = time.monotonic()
        # pause=0 interno porque el rate_lock ya espacia el inicio de cada petición
        d, _ = fetch_unit_range(session, cfg["base_url"], code, a, b, pause=0.0)
        save_gz(d, p)

    tasks = [(c, a, b) for c in codes for a, b in ranges if not path_for(c, a, b).exists()]
    print(f"Pendientes por descargar: {len(tasks)} de {len(codes) * len(ranges)} ventanas.")

    with ThreadPoolExecutor(max_workers=workers) as pool:
        future_map = {pool.submit(_task, c, a, b): (c, a, b) for c, a, b in tasks}
        for fut in tqdm(as_completed(future_map), total=len(future_map), desc="Descarga GPS"):
            c, a, b = future_map[fut]
            try:
                fut.result()
            except Exception as exc:
                msg = str(exc).replace(cfg["token"], "[OCULTO]")
                errors.append(
                    {
                        "codigo": c,
                        "desde": a.isoformat(),
                        "hasta": b.isoformat(),
                        "error": msg,
                    }
                )
                pd.DataFrame(errors).to_csv(err_path, index=False)
                if "HTTP 401" in msg or "HTTP 403" in msg or "Cobertura recortada" in msg:
                    raise RuntimeError(msg) from None

    pd.DataFrame(errors, columns=["codigo", "desde", "hasta", "error"]).to_csv(err_path, index=False)
    expected = [path_for(c, a, b) for c in codes for a, b in ranges]
    missing = [str(p) for p in expected if not p.exists()]
    (GPS_RAW_DIR / "faltantes.txt").write_text("\n".join(missing))
    print(f"Completos: {len(expected) - len(missing)}/{len(expected)} | Faltantes: {len(missing)}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Ingesta GPS Millennium")
    parser.add_argument("--mode", choices=["sample", "full"], default="sample")
    args = parser.parse_args()

    cfg = load_config()
    codes = extract_unit_codes(EXCEL_PATH)
    ranges = build_ranges(cfg["start"], cfg["end"], DAYS_PER_CHUNK)
    print(f"Unidades: {len(codes)} | Ventanas: {len(ranges)} | Peticiones mínimas: {len(codes) * len(ranges)}")

    session = requests.Session()
    session.headers.update({"X-API-Key": cfg["token"]})

    if args.mode == "sample":
        run_sample(cfg, session, codes, ranges)
    else:
        run_full(cfg, session, codes, ranges)


if __name__ == "__main__":
    main()
