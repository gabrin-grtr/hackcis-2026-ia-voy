"""Procesamiento y filtrado de telemetría GPS cruda a tabla diaria limpia.

Reglas aplicadas:
- Deduplicación de posiciones y eventos repetidos en el tiempo.
- Zona horaria Lima (America/Lima) en posiciones y eventos.
- Sin señal != 0 km: días sin cobertura o sin reportes quedan como NaN en métricas de actividad.
- No se usa 'ignition' como señal confiable; se usa velocidad (> 0) y sensor 'Movimiento'.
- Odómetro: diferencias positivas de 'Odómetro Total' con filtro anti-saltos.
"""

from __future__ import annotations

from concurrent.futures import ProcessPoolExecutor, as_completed
import gzip
import json
import os
from pathlib import Path

import numpy as np
import pandas as pd
from tqdm import tqdm

GPS_RAW_DIR = Path("data/raw/gps")
PROCESSED_DIR = Path("data/processed")
START_DATE = "2026-09-01"
END_DATE = "2026-11-01"


def _parse_numeric(series: pd.Series) -> pd.Series:
    """Extrae el valor numérico inicial de cadenas como '962 km' o '12.79 v'."""
    extracted = series.astype(str).str.extract(r"([-+]?[0-9]+(?:\.[0-9]+)?)")[0]
    return pd.to_numeric(extracted, errors="coerce")


def _load_unit_frames(unit_dir: Path) -> tuple[pd.DataFrame, pd.DataFrame, list[tuple[str, str]]]:
    """Carga y deduplica posiciones y eventos de todos los .json.gz de una unidad."""
    points = []
    events = []
    covered_ranges = []

    for gz_path in sorted(unit_dir.glob("*.json.gz")):
        stem = gz_path.name.replace(".json.gz", "")
        parts = stem.split("_")
        if len(parts) == 2:
            covered_ranges.append((parts[0], parts[1]))

        with gzip.open(gz_path, "rt", encoding="utf-8") as f:
            d = json.load(f)

        for seg in d.get("historial", {}).get("items", []):
            status = seg.get("status")
            for pos in seg.get("positions") or []:
                sensors = pos.get("sensores") or {}
                points.append(
                    {
                        "id": pos.get("id"),
                        "fecha": pos.get("t"),
                        "velocidad": pos.get("s"),
                        "lat": pos.get("lat"),
                        "lng": pos.get("lng"),
                        "estado_segmento": status,
                        "movimiento": sensors.get("Movimiento"),
                        "odometro": sensors.get("Odómetro Total"),
                        "horas_motor": sensors.get("Horas de motor"),
                        "potencia_senal": sensors.get("Potencia Señal"),
                        "bateria_ext": sensors.get("Batería Ext"),
                        "bloqueo": sensors.get("Bloqueo"),
                    }
                )

        events.extend(d.get("eventos", {}).get("items") or [])

    df_p = pd.DataFrame(points)
    if not df_p.empty:
        df_p = df_p.drop_duplicates(subset=["id", "fecha", "lat", "lng"]).copy()
        df_p["fecha"] = pd.to_datetime(df_p["fecha"], errors="coerce")
        df_p = df_p.dropna(subset=["fecha"]).sort_values("fecha")
        df_p["velocidad"] = pd.to_numeric(df_p["velocidad"], errors="coerce")
        df_p["dia"] = df_p["fecha"].dt.strftime("%Y-%m-%d")

    df_e = pd.DataFrame(events)
    if not df_e.empty:
        dedup_cols = ["id"] if "id" in df_e.columns and df_e["id"].notna().all() else ["time", "type", "message"]
        df_e = df_e.drop_duplicates(subset=dedup_cols).copy()
        dt_utc = pd.to_datetime(df_e["time"], utc=True, errors="coerce")
        df_e["dia"] = dt_utc.dt.tz_convert("America/Lima").dt.strftime("%Y-%m-%d")

    return df_p, df_e, covered_ranges


def _aggregate_daily(
    code: str,
    df_p: pd.DataFrame,
    df_e: pd.DataFrame,
    covered_ranges: list[tuple[str, str]],
) -> pd.DataFrame:
    """Construye la tabla diaria limpia para una unidad."""
    idx = pd.date_range(START_DATE, END_DATE, freq="D").strftime("%Y-%m-%d")
    f = pd.DataFrame(index=idx)
    f.index.name = "dia"
    f["codigo_unidad"] = code
    f["cobertura_descarga"] = 0

    for a_str, b_str in covered_ranges:
        a_fmt = f"{a_str[:4]}-{a_str[4:6]}-{a_str[6:8]}"
        b_fmt = f"{b_str[:4]}-{b_str[4:6]}-{b_str[6:8]}"
        f.loc[(f.index >= a_fmt) & (f.index < b_fmt), "cobertura_descarga"] = 1

    f["puntos_gps"] = 0
    f["eventos_total"] = 0

    if not df_p.empty:
        g = df_p.groupby("dia")
        f["puntos_gps"] = g.size().reindex(idx, fill_value=0)
        f["velocidad_media"] = g["velocidad"].mean()
        f["velocidad_max"] = g["velocidad"].max()
        f["velocidad_p95"] = g["velocidad"].quantile(0.95)
        f["fraccion_movimiento_vel"] = (
            df_p["velocidad"].gt(0).where(df_p["velocidad"].notna()).groupby(df_p["dia"]).mean()
        )
        f["fraccion_movimiento_sensor"] = (
            df_p["movimiento"].eq("ON").where(df_p["movimiento"].notna()).groupby(df_p["dia"]).mean()
        )

        # Odómetro Total (km) con filtro anti-saltos (máx 100 km entre puntos consecutivos)
        odo = _parse_numeric(df_p["odometro"])
        delta_odo = odo.diff().where(df_p["dia"].eq(df_p["dia"].shift()))
        delta_odo = delta_odo.where(delta_odo.between(0, 100))
        f["km_recorridos"] = delta_odo.groupby(df_p["dia"]).sum(min_count=1)

        # Horas de motor con filtro anti-saltos (máx 24 h entre puntos)
        hm = _parse_numeric(df_p["horas_motor"])
        delta_hm = hm.diff().where(df_p["dia"].eq(df_p["dia"].shift()))
        delta_hm = delta_hm.where(delta_hm.between(0, 24))
        f["horas_motor"] = delta_hm.groupby(df_p["dia"]).sum(min_count=1)

        # Señal y batería externa
        f["senal_media_pct"] = _parse_numeric(df_p["potencia_senal"]).groupby(df_p["dia"]).mean()
        f["bateria_ext_min_v"] = _parse_numeric(df_p["bateria_ext"]).groupby(df_p["dia"]).min()

        # Conducción nocturna aproximada (22:00 - 05:59 hora Lima) en movimiento
        horas = df_p["fecha"].dt.hour
        es_noche = (horas >= 22) | (horas < 6)
        en_mov = df_p["velocidad"].gt(0)
        f["puntos_nocturnos_mov"] = (es_noche & en_mov).groupby(df_p["dia"]).sum()

    if not df_e.empty:
        f["eventos_total"] = df_e.groupby("dia").size().reindex(idx, fill_value=0)
        for typ in ["overspeed", "night_driving", "offline_duration", "stop_duration", "unplugged", "custom"]:
            f[f"eventos_{typ}"] = (
                df_e[df_e["type"].eq(typ)].groupby("dia").size().reindex(idx, fill_value=0)
            )

    # Regla estricta: sin reportes != 0 km -> marcar bandera y dejar actividad en NaN
    f["sin_reportes"] = f["puntos_gps"].eq(0).astype(int)
    cols_actividad = [
        "km_recorridos",
        "horas_motor",
        "velocidad_media",
        "velocidad_max",
        "velocidad_p95",
        "fraccion_movimiento_vel",
        "fraccion_movimiento_sensor",
        "senal_media_pct",
        "bateria_ext_min_v",
        "puntos_nocturnos_mov",
    ]
    for c in cols_actividad:
        if c in f.columns:
            f.loc[f["sin_reportes"] == 1, c] = np.nan

    return f.reset_index()


def _procesar_unidad(unit_dir: Path) -> pd.DataFrame:
    """Carga y agrega diariamente una sola unidad."""
    df_p, df_e, ranges = _load_unit_frames(unit_dir)
    return _aggregate_daily(unit_dir.name, df_p, df_e, ranges)


def procesar_todos(raw_dir: Path = GPS_RAW_DIR, out_dir: Path = PROCESSED_DIR) -> pd.DataFrame:
    """Procesa en paralelo todas las unidades descargadas."""
    unit_dirs = sorted([d for d in raw_dir.iterdir() if d.is_dir()])
    if not unit_dirs:
        raise RuntimeError("No hay carpetas de unidades en data/raw/gps/")

    workers = min(8, os.cpu_count() or 4)
    frames = []
    with ProcessPoolExecutor(max_workers=workers) as pool:
        futures = [pool.submit(_procesar_unidad, d) for d in unit_dirs]
        for fut in tqdm(as_completed(futures), total=len(futures), desc=f"Procesando GPS ({workers} proc)"):
            frames.append(fut.result())

    df_all = pd.concat(frames, ignore_index=True).sort_values(["codigo_unidad", "dia"]).reset_index(drop=True)
    out_dir.mkdir(parents=True, exist_ok=True)
    out_path = out_dir / "gps_diario.parquet"
    df_all.to_parquet(out_path, index=False)
    print(f"Guardado {out_path}: {df_all.shape[0]} filas | {df_all['codigo_unidad'].nunique()} unidades")
    return df_all


if __name__ == "__main__":
    procesar_todos()
