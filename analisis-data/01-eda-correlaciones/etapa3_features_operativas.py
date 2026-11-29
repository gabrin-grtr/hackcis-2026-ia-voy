"""Etapa 3: Ingeniería de señales operativas punto en el tiempo (< fecha_esperada).

Construye variables de primer, segundo y tercer orden respetando:
- Sin fuga temporal: solo datos GPS estrictamente anteriores a fecha_esperada.
- Semántica física: tiempo ciego (sin_reportes) separado de días detenido con señal.
- Excluye semana 36 como objetivo GPS (sin ventana GPS previa suficiente).
"""

from __future__ import annotations

import numpy as np
import pandas as pd

from config_eda import (
    MIN_SEMANA_GPS_OBJETIVO,
    UMBRAL_COBERTURA_MINIMA_VENTANA,
    VENTANAS_DIAS,
)


def _pendiente_lineal(serie: pd.Series) -> float:
    """Calcula la pendiente diaria de una serie temporal válida."""
    y = serie.dropna().to_numpy(dtype=float)
    if len(y) < 3:
        return np.nan
    x = np.arange(len(y), dtype=float)
    x_c = x - x.mean()
    denom = float((x_c**2).sum())
    if denom == 0.0:
        return 0.0
    return float(((x_c) * (y - y.mean())).sum() / denom)


def _extraer_ventana_gps(g_unit: pd.DataFrame, fecha_cuota: pd.Timestamp, dias: int) -> dict[str, float]:
    """Extrae métricas GPS en [fecha_cuota - dias, fecha_cuota - 1 día]."""
    inicio = fecha_cuota - pd.Timedelta(days=dias)
    fin = fecha_cuota - pd.Timedelta(days=1)
    w = g_unit[(g_unit["dia_dt"] >= inicio) & (g_unit["dia_dt"] <= fin)]

    pref = f"gps_{dias}d"
    if w.empty or w["cobertura_descarga"].sum() == 0:
        return {f"{pref}_cobertura_pct": 0.0}

    cov = w[w["cobertura_descarga"] == 1]
    n_cov = len(cov)
    con_senal = cov[cov["sin_reportes"] == 0]
    tasa_tiempo_ciego = float(cov["sin_reportes"].mean())

    # Solo calculamos actividad si hay suficiente tiempo observado
    if len(con_senal) == 0 or (1.0 - tasa_tiempo_ciego) < UMBRAL_COBERTURA_MINIMA_VENTANA:
        return {
            f"{pref}_cobertura_pct": round(100.0 * n_cov / dias, 2),
            f"{pref}_tasa_tiempo_ciego": tasa_tiempo_ciego,
        }

    km = con_senal["km_recorridos_wins"] if "km_recorridos_wins" in con_senal else con_senal["km_recorridos"]
    vel = con_senal["velocidad_media"]
    mov = con_senal["fraccion_movimiento_vel"]

    # Días detenido con señal activa: tiene reportes pero < 5 km/día y < 5 % en movimiento
    detenido_con_senal = ((km.fillna(0) < 5.0) & (mov.fillna(0) < 0.05)).mean()

    res = {
        f"{pref}_cobertura_pct": round(100.0 * n_cov / dias, 2),
        f"{pref}_tasa_tiempo_ciego": tasa_tiempo_ciego,
        f"{pref}_dias_detenido_senal_pct": float(detenido_con_senal),
        f"{pref}_km_media": float(km.mean()),
        f"{pref}_km_std": float(km.std(ddof=0)) if len(km) > 1 else 0.0,
        f"{pref}_km_total": float(km.sum()),
        f"{pref}_vel_media": float(vel.mean()),
        f"{pref}_vel_max_p95": float(con_senal["velocidad_p95"].mean()) if "velocidad_p95" in con_senal else np.nan,
        f"{pref}_frac_mov": float(mov.mean()),
        f"{pref}_eventos_dia": float(con_senal["eventos_total"].mean()),
        f"{pref}_pendiente_km": _pendiente_lineal(km),
    }

    if "puntos_nocturnos_mov" in con_senal and "puntos_gps" in con_senal:
        tot_pts = con_senal["puntos_gps"].sum()
        res[f"{pref}_ratio_nocturno"] = (
            float(con_senal["puntos_nocturnos_mov"].sum() / tot_pts) if tot_pts > 0 else 0.0
        )
    if "senal_media_pct" in con_senal:
        res[f"{pref}_senal_media"] = float(con_senal["senal_media_pct"].mean())
    if "bateria_ext_min_v" in con_senal:
        res[f"{pref}_bat_ext_min"] = float(con_senal["bateria_ext_min_v"].min())
    if "eventos_overspeed" in con_senal:
        res[f"{pref}_overspeed_dia"] = float(con_senal["eventos_overspeed"].mean())

    return res


def construir_dataset_eda(
    df_fin: pd.DataFrame,
    gps_limpio: pd.DataFrame,
    solo_observables_gps: bool = True,
) -> pd.DataFrame:
    """Cruza señales financieras previas con ventanas GPS punto en el tiempo."""
    gps = gps_limpio.copy()
    gps["dia_dt"] = pd.to_datetime(gps["dia"])
    gps_por_unidad = {u: g.sort_values("dia_dt") for u, g in gps.groupby("codigo_unidad")}

    base = df_fin.copy()
    if solo_observables_gps:
        base = base[
            base["target_observable"] & (base["semana_iso"] >= MIN_SEMANA_GPS_OBJETIVO)
        ].copy()

    filas = []
    for _, row in base.iterrows():
        u = row["codigo_unidad"]
        t_cuota = row["fecha_esperada"]
        feat = row.to_dict()

        g_unit = gps_por_unidad.get(u)
        if g_unit is not None:
            for d in VENTANAS_DIAS:
                feat.update(_extraer_ventana_gps(g_unit, t_cuota, d))

        # Derivaciones de segundo y tercer orden (ratios de cambio y cruces físico-financieros)
        km_7 = feat.get("gps_7d_km_media", np.nan)
        km_28 = feat.get("gps_28d_km_media", np.nan)
        km_14 = feat.get("gps_14d_km_media", np.nan)
        feat["ratio_km_7d_vs_28d"] = float(km_7 / (km_28 + 1.0)) if pd.notna(km_7) and pd.notna(km_28) else np.nan
        feat["ratio_km_7d_vs_14d"] = float(km_7 / (km_14 + 1.0)) if pd.notna(km_7) and pd.notna(km_14) else np.nan
        feat["delta_km_7d_menos_28d"] = float(km_7 - km_28) if pd.notna(km_7) and pd.notna(km_28) else np.nan

        mov_7 = feat.get("gps_7d_frac_mov", np.nan)
        mov_28 = feat.get("gps_28d_frac_mov", np.nan)
        feat["delta_mov_7d_menos_28d"] = float(mov_7 - mov_28) if pd.notna(mov_7) and pd.notna(mov_28) else np.nan

        # Cruce físico-financiero: intensidad operativa combinada con historial de atrasos
        tasa_atraso = feat.get("fin_tasa_atraso_prev", np.nan)
        if pd.notna(km_7) and pd.notna(tasa_atraso):
            feat["riesgo_cruzado_atraso_sobre_km"] = float((tasa_atraso + 0.05) / (km_7 + 10.0))
        else:
            feat["riesgo_cruzado_atraso_sobre_km"] = np.nan

        filas.append(feat)

    return pd.DataFrame(filas)
