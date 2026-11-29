"""Extractor rápido de micro-dinámica diaria de viajes (segmentos drive y stop).

Lee únicamente la cabecera de segmentos en historial.items (sin iterar millones
de pings individuales) para obtener:
- Cantidad y duración media de carreras (drive)
- Paradas comerciales cortas (3–45 min) frente a paradas largas (> 2 h)
- Hora de arranque, cierre y amplitud de jornada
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
OUT_MICRO_PATH = Path("data/processed/gps_microdinamica_diaria.parquet")
START_DATE = "2026-09-01"
END_DATE = "2026-11-01"


def _procesar_unidad_segmentos(unit_dir: Path) -> pd.DataFrame:
    code = unit_dir.name
    idx = pd.date_range(START_DATE, END_DATE, freq="D").strftime("%Y-%m-%d")
    seen_seg: set[tuple] = set()
    por_dia: dict[str, dict] = {}

    for gz_path in sorted(unit_dir.glob("*.json.gz")):
        with gzip.open(gz_path, "rt", encoding="utf-8") as f:
            d = json.load(f)

        for seg in d.get("historial", {}).get("items", []):
            st = seg.get("status")
            if st not in ("drive", "stop"):
                continue
            start_obj = seg.get("start") or {}
            end_obj = seg.get("end") or {}
            t_ini = (start_obj.get("time") or {}).get("timestamp")
            t_fin = (end_obj.get("time") or {}).get("timestamp")
            fmt_ini = (start_obj.get("time") or {}).get("formatted")
            if not t_ini or not t_fin or not fmt_ini:
                continue

            key = (st, int(t_ini), int(t_fin))
            if key in seen_seg:
                continue
            seen_seg.add(key)

            # formatted viene como 'DD-MM-YYYY HH:MM:SS'
            try:
                dia_str = f"{fmt_ini[6:10]}-{fmt_ini[3:5]}-{fmt_ini[0:2]}"
                hora_dec = int(fmt_ini[11:13]) + int(fmt_ini[14:16]) / 60.0
            except (ValueError, IndexError):
                continue

            if dia_str < START_DATE or dia_str > END_DATE:
                continue

            dur_min = max(0.0, (int(t_fin) - int(t_ini)) / 60.0)
            acc = por_dia.setdefault(
                dia_str,
                {
                    "drive_durs": [],
                    "drive_horas": [],
                    "stop_cortas": 0,
                    "stop_largas": 0,
                },
            )
            if st == "drive" and dur_min >= 2.0:
                acc["drive_durs"].append(dur_min)
                acc["drive_horas"].append(hora_dec)
            elif st == "stop":
                if 3.0 <= dur_min <= 45.0:
                    acc["stop_cortas"] += 1
                elif dur_min >= 120.0:
                    acc["stop_largas"] += 1

    rows = []
    for dia_str in idx:
        acc = por_dia.get(dia_str)
        if not acc or not acc["drive_durs"]:
            rows.append(
                {
                    "dia": dia_str,
                    "codigo_unidad": code,
                    "n_viajes_dia": 0,
                    "duracion_viaje_media_min": np.nan,
                    "horas_drive_dia": 0.0,
                    "n_paradas_cortas_dia": acc["stop_cortas"] if acc else 0,
                    "n_paradas_largas_dia": acc["stop_largas"] if acc else 0,
                    "hora_primer_viaje": np.nan,
                    "amplitud_jornada_hrs": np.nan,
                }
            )
        else:
            durs = acc["drive_durs"]
            hrs = acc["drive_horas"]
            rows.append(
                {
                    "dia": dia_str,
                    "codigo_unidad": code,
                    "n_viajes_dia": len(durs),
                    "duracion_viaje_media_min": float(np.mean(durs)),
                    "horas_drive_dia": float(np.sum(durs) / 60.0),
                    "n_paradas_cortas_dia": acc["stop_cortas"],
                    "n_paradas_largas_dia": acc["stop_largas"],
                    "hora_primer_viaje": float(np.min(hrs)),
                    "amplitud_jornada_hrs": float(np.max(hrs) - np.min(hrs)),
                }
            )
    return pd.DataFrame(rows)


def main() -> None:
    unit_dirs = sorted([d for d in GPS_RAW_DIR.iterdir() if d.is_dir()])
    workers = min(8, os.cpu_count() or 4)
    frames = []
    with ProcessPoolExecutor(max_workers=workers) as pool:
        futs = [pool.submit(_procesar_unidad_segmentos, d) for d in unit_dirs]
        for fut in tqdm(as_completed(futs), total=len(futs), desc=f"Micro-dinámica ({workers} proc)"):
            frames.append(fut.result())

    df_all = pd.concat(frames, ignore_index=True).sort_values(["codigo_unidad", "dia"]).reset_index(drop=True)
    OUT_MICRO_PATH.parent.mkdir(parents=True, exist_ok=True)
    df_all.to_parquet(OUT_MICRO_PATH, index=False)
    print(f"Guardado {OUT_MICRO_PATH}: {df_all.shape}")


if __name__ == "__main__":
    main()
