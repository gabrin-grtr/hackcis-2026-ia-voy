"""Extractor optimizado y paralelo de telemetría diaria avanzada (Fase 1B).

Extrae métricas por franja horaria, conducción brusca, salud de hardware,
geocercas y macro-zonas anónimas (Ley 29733) sin almacenar coordenadas.
"""

from __future__ import annotations

from collections import Counter
from concurrent.futures import ProcessPoolExecutor, as_completed
import gzip
import json
import math
import os
from pathlib import Path

import numpy as np
import pandas as pd
from tqdm import tqdm

from config_hipotesis_1b import END_DATE, GPS_AVANZADO_PATH, GPS_RAW_DIR, START_DATE


def _parse_float(val: object) -> float:
    """Extrae rápidamente el primer número de cadenas como '962 km' o '12.7 v'."""
    if val is None:
        return np.nan
    if isinstance(val, (int, float)):
        return float(val)
    s = str(val).strip()
    if not s:
        return np.nan
    num = []
    dot_seen = False
    for i, ch in enumerate(s):
        if ch.isdigit():
            num.append(ch)
        elif ch == "." and not dot_seen:
            dot_seen = True
            num.append(ch)
        elif ch == "-" and i == 0:
            num.append(ch)
        elif num:
            break
    if not num or num == ["-"]:
        return np.nan
    try:
        return float("".join(num))
    except ValueError:
        return np.nan


def _clasificar_macrozona(lat: float, lng: float) -> str:
    """Asigna una macro-zona anónima aproximada dentro de Lima/Callao."""
    if not (-12.45 <= lat <= -11.75 and -77.25 <= lng <= -76.65):
        return "Fuera_Lima"
    if lng < -77.085 and lat > -12.12:
        return "Oeste_Callao"
    if lat > -11.98:
        return "Norte"
    if lat < -12.13:
        return "Sur"
    if lng > -76.98:
        return "Este"
    return "Centro"


def _franja_horaria(hora: int) -> str:
    if 6 <= hora < 12:
        return "manana"
    if 12 <= hora < 18:
        return "tarde"
    if 18 <= hora < 22:
        return "noche"
    return "madrugada"


def _es_hora_pico(hora: int) -> bool:
    return (7 <= hora <= 10) or (17 <= hora <= 20)


def _procesar_unidad_avanzado(
    unit_dir: Path,
    end_date: str = END_DATE,
    start_date: str = START_DATE,
    file_glob: str = "*.json.gz",
) -> pd.DataFrame:
    """Procesa todos los .json.gz de una unidad a resumen diario avanzado."""
    code = unit_dir.name
    idx = pd.date_range(start_date, end_date, freq="D").strftime("%Y-%m-%d")

    covered_days: set[str] = set()
    seen_pos: set[tuple] = set()
    seen_ev: set[tuple] = set()

    # Acumuladores por día
    diario: dict[str, dict] = {}
    odo_pts: dict[str, list[tuple[str, float]]] = {}

    def _get_day(d_str: str) -> dict:
        if d_str not in diario:
            diario[d_str] = {
                "pts": 0,
                "pts_mov": 0,
                "pts_lenta": 0,
                "pts_alta90": 0,
                "pts_pico": 0,
                "pts_pico_mov": 0,
                "pts_pico_lenta": 0,
                "pts_sin_gnss": 0,
                "acel_brusca": 0,
                "freno_brusco": 0,
                "giro_brusco": 0,
                "mal_uso_noche": 0,
                "vel_sum": 0.0,
                "vel_n": 0,
                "bat_ext_min": np.nan,
                "bat_int_min": np.nan,
                "senal_sum": 0.0,
                "senal_n": 0,
                "franja_tot": Counter(),
                "franja_mov": Counter(),
                "macrozonas": Counter(),
                "celdas": Counter(),
                "ev_offline_cnt": 0,
                "ev_offline_seg": 0.0,
                "ev_stop_cnt": 0,
                "ev_stop_seg": 0.0,
                "ev_overspeed": 0,
                "ev_night": 0,
                "ev_zone_in": 0,
                "ev_zone_out": 0,
                "ev_out_lima": 0,
            }
        return diario[d_str]

    for gz_path in sorted(unit_dir.glob(file_glob)):
        parts = gz_path.name.replace(".json.gz", "").split("_")
        if len(parts) == 2:
            a_dt = pd.to_datetime(parts[0], format="%Y%m%d")
            b_dt = pd.to_datetime(parts[1], format="%Y%m%d")
            for d_cov in pd.date_range(a_dt, b_dt - pd.Timedelta(days=1), freq="D"):
                covered_days.add(d_cov.strftime("%Y-%m-%d"))

        with gzip.open(gz_path, "rt", encoding="utf-8") as f:
            data = json.load(f)

        for seg in data.get("historial", {}).get("items", []):
            for pos in seg.get("positions") or []:
                t_str = pos.get("t")
                if not t_str or len(t_str) < 13:
                    continue
                key = (pos.get("id"), t_str, pos.get("lat"), pos.get("lng"))
                if key in seen_pos:
                    continue
                seen_pos.add(key)

                dia_str = t_str[:10]
                if dia_str < start_date or dia_str > end_date:
                    continue
                try:
                    hora = int(t_str[11:13])
                except ValueError:
                    continue

                acc = _get_day(dia_str)
                acc["pts"] += 1

                vel = pos.get("s")
                vel_f = float(vel) if isinstance(vel, (int, float)) else _parse_float(vel)
                en_mov = False
                if not math.isnan(vel_f):
                    acc["vel_sum"] += vel_f
                    acc["vel_n"] += 1
                    en_mov = vel_f > 0
                    if en_mov:
                        acc["pts_mov"] += 1
                        if vel_f <= 15.0:
                            acc["pts_lenta"] += 1
                    if vel_f > 90.0:
                        acc["pts_alta90"] += 1

                fr = _franja_horaria(hora)
                acc["franja_tot"][fr] += 1
                if en_mov:
                    acc["franja_mov"][fr] += 1

                if _es_hora_pico(hora):
                    acc["pts_pico"] += 1
                    if en_mov:
                        acc["pts_pico_mov"] += 1
                        if vel_f <= 15.0:
                            acc["pts_pico_lenta"] += 1

                lat = pos.get("lat")
                lng = pos.get("lng")
                if isinstance(lat, (int, float)) and isinstance(lng, (int, float)):
                    mz = _clasificar_macrozona(float(lat), float(lng))
                    acc["macrozonas"][mz] += 1
                    # Grilla anónima ~2 km (0.02 grados)
                    acc["celdas"][(round(float(lat) / 0.02), round(float(lng) / 0.02))] += 1

                sens = pos.get("sensores") or {}
                if sens.get("GNSS / GPS") == "Sin ubicación":
                    acc["pts_sin_gnss"] += 1

                b_ext = _parse_float(sens.get("Batería Ext"))
                if not math.isnan(b_ext):
                    acc["bat_ext_min"] = b_ext if math.isnan(acc["bat_ext_min"]) else min(acc["bat_ext_min"], b_ext)
                b_int = _parse_float(sens.get("Batería Int"))
                if not math.isnan(b_int):
                    acc["bat_int_min"] = b_int if math.isnan(acc["bat_int_min"]) else min(acc["bat_int_min"], b_int)

                sen = _parse_float(sens.get("Potencia Señal"))
                if not math.isnan(sen):
                    acc["senal_sum"] += sen
                    acc["senal_n"] += 1

                acel_on = str(sens.get("Aceleracion Brusca", "")).strip() not in ("", "0", "OFF", "No", "None")
                freno_on = str(sens.get("Frenado brusco", "")).strip() not in ("", "0", "OFF", "No", "None")
                giro_on = str(sens.get("Giro brusco", "")).strip() not in ("", "0", "OFF", "No", "None")
                if acel_on:
                    acc["acel_brusca"] += 1
                if freno_on:
                    acc["freno_brusco"] += 1
                if giro_on:
                    acc["giro_brusco"] += 1
                if (acel_on or freno_on or giro_on) and fr in ("noche", "madrugada"):
                    acc["mal_uso_noche"] += 1

                odo_f = _parse_float(sens.get("Odómetro Total"))
                if not math.isnan(odo_f):
                    odo_pts.setdefault(dia_str, []).append((t_str, odo_f))

        # Eventos (UTC -> America/Lima, -5 horas)
        ev_items = data.get("eventos", {}).get("items") or []
        if ev_items:
            for ev in ev_items:
                ev_id = ev.get("id")
                ev_key = (ev_id,) if ev_id is not None else (ev.get("time"), ev.get("type"), ev.get("message"))
                if ev_key in seen_ev:
                    continue
                seen_ev.add(ev_key)
                t_ev = ev.get("time")
                if not t_ev:
                    continue
                dt_lima = pd.to_datetime(t_ev, utc=True, errors="coerce")
                if pd.isna(dt_lima):
                    continue
                dia_ev = dt_lima.tz_convert("America/Lima").strftime("%Y-%m-%d")
                if dia_ev < start_date or dia_ev > end_date:
                    continue
                acc = _get_day(dia_ev)
                typ = ev.get("type")
                dur = float(ev.get("duration_seconds") or 0.0)
                if typ == "offline_duration":
                    acc["ev_offline_cnt"] += 1
                    acc["ev_offline_seg"] += dur
                elif typ == "stop_duration":
                    acc["ev_stop_cnt"] += 1
                    acc["ev_stop_seg"] += dur
                elif typ == "overspeed":
                    acc["ev_overspeed"] += 1
                elif typ == "night_driving":
                    acc["ev_night"] += 1
                elif typ == "zone_in":
                    acc["ev_zone_in"] += 1
                elif typ == "zone_out":
                    acc["ev_zone_out"] += 1
                    add = ev.get("additional") or {}
                    if isinstance(add, dict) and str(add.get("geofence", "")).strip().lower() == "lima":
                        acc["ev_out_lima"] += 1

    # Construcción de filas diarias finales
    rows = []
    for dia_str in idx:
        cov = 1 if dia_str in covered_days else 0
        acc = diario.get(dia_str)
        pts = acc["pts"] if acc else 0
        sin_rep = 1 if pts == 0 else 0

        km_dia = np.nan
        if dia_str in odo_pts and len(odo_pts[dia_str]) >= 2:
            pts_odo = sorted(odo_pts[dia_str], key=lambda x: x[0])
            diffs = [pts_odo[i][1] - pts_odo[i - 1][1] for i in range(1, len(pts_odo))]
            valid_diffs = [d for d in diffs if 0.0 <= d <= 100.0]
            if valid_diffs:
                km_dia = float(min(sum(valid_diffs), 800.0))

        row = {
            "dia": dia_str,
            "codigo_unidad": code,
            "cobertura_descarga": cov,
            "sin_reportes": sin_rep,
            "puntos_gps": pts,
            "km_recorridos": km_dia if sin_rep == 0 else np.nan,
            "vel_media": (acc["vel_sum"] / acc["vel_n"]) if acc and acc["vel_n"] > 0 else np.nan,
            "frac_mov": (acc["pts_mov"] / pts) if acc and pts > 0 else np.nan,
            "frac_vel_lenta_0_15": (acc["pts_lenta"] / acc["pts_mov"]) if acc and acc["pts_mov"] > 0 else np.nan,
            "frac_vel_alta_90": (acc["pts_alta90"] / pts) if acc and pts > 0 else np.nan,
            "frac_mov_pico": (acc["pts_pico_mov"] / acc["pts_pico"]) if acc and acc["pts_pico"] > 0 else np.nan,
            "frac_lenta_pico": (acc["pts_pico_lenta"] / acc["pts_pico_mov"]) if acc and acc["pts_pico_mov"] > 0 else np.nan,
            "frac_sin_gnss": (acc["pts_sin_gnss"] / pts) if acc and pts > 0 else np.nan,
            "bat_ext_min": acc["bat_ext_min"] if acc and sin_rep == 0 else np.nan,
            "bat_int_min": acc["bat_int_min"] if acc and sin_rep == 0 else np.nan,
            "senal_media": (acc["senal_sum"] / acc["senal_n"]) if acc and acc["senal_n"] > 0 else np.nan,
            "acel_brusca_cnt": acc["acel_brusca"] if acc else 0,
            "freno_brusco_cnt": acc["freno_brusco"] if acc else 0,
            "giro_brusco_cnt": acc["giro_brusco"] if acc else 0,
            "mal_uso_noche_cnt": acc["mal_uso_noche"] if acc else 0,
            "ev_offline_cnt": acc["ev_offline_cnt"] if acc else 0,
            "ev_offline_hrs": (acc["ev_offline_seg"] / 3600.0) if acc else 0.0,
            "ev_stop_cnt": acc["ev_stop_cnt"] if acc else 0,
            "ev_stop_hrs": (acc["ev_stop_seg"] / 3600.0) if acc else 0.0,
            "ev_overspeed": acc["ev_overspeed"] if acc else 0,
            "ev_night": acc["ev_night"] if acc else 0,
            "ev_zone_in": acc["ev_zone_in"] if acc else 0,
            "ev_zone_out": acc["ev_zone_out"] if acc else 0,
            "ev_out_lima": acc["ev_out_lima"] if acc else 0,
            "n_celdas_unicas": len(acc["celdas"]) if acc and sin_rep == 0 else np.nan,
            "macrozona_dominante": (
                acc["macrozonas"].most_common(1)[0][0] if acc and acc["macrozonas"] else None
            ),
        }

        for fr in ("manana", "tarde", "noche", "madrugada"):
            tot_fr = acc["franja_tot"][fr] if acc else 0
            mov_fr = acc["franja_mov"][fr] if acc else 0
            row[f"frac_mov_{fr}"] = (mov_fr / tot_fr) if tot_fr > 0 else np.nan
            row[f"share_pts_{fr}"] = (tot_fr / pts) if acc and pts > 0 else np.nan

        for mz in ("Norte", "Sur", "Centro", "Este", "Oeste_Callao", "Fuera_Lima"):
            tot_mz = sum(acc["macrozonas"].values()) if acc else 0
            row[f"share_mz_{mz}"] = (acc["macrozonas"][mz] / tot_mz) if tot_mz > 0 else np.nan

        rows.append(row)

    return pd.DataFrame(rows)


def main(end_date: str = END_DATE, out_path: Path = GPS_AVANZADO_PATH) -> None:
    unit_dirs = sorted([d for d in GPS_RAW_DIR.iterdir() if d.is_dir()])
    workers = min(8, os.cpu_count() or 4)
    frames = []
    with ProcessPoolExecutor(max_workers=workers) as pool:
        futs = [pool.submit(_procesar_unidad_avanzado, d, end_date) for d in unit_dirs]
        for fut in tqdm(as_completed(futs), total=len(futs), desc=f"GPS Avanzado ({workers} proc)"):
            frames.append(fut.result())

    df_all = pd.concat(frames, ignore_index=True).sort_values(["codigo_unidad", "dia"]).reset_index(drop=True)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    df_all.to_parquet(out_path, index=False)
    print(f"Guardado {out_path}: {df_all.shape}")


if __name__ == "__main__":
    main()
