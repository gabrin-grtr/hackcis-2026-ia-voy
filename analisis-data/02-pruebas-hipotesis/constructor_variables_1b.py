"""Constructor de variables punto en el tiempo para hipótesis H1–H16 (Fase 1B)."""

from __future__ import annotations

import numpy as np
import pandas as pd
from scipy.spatial.distance import jensenshannon

from config_hipotesis_1b import (
    FECHAS_FERIADOS_EVENTOS,
    FEATURES_1B_PATH,
    GPS_AVANZADO_PATH,
    MIN_SEMANA_GPS_OBJETIVO,
    PAGOS_HISTORIA_PATH,
)
import sys
from pathlib import Path
sys.path.append(str(Path(__file__).resolve().parent.parent / "01-eda-correlaciones"))
from etapa2_target_baseline import construir_features_financieras_previas

MZ_COLS = [
    "share_mz_Norte",
    "share_mz_Sur",
    "share_mz_Centro",
    "share_mz_Este",
    "share_mz_Oeste_Callao",
    "share_mz_Fuera_Lima",
]


def _js_macrozona(w7: pd.DataFrame, w28: pd.DataFrame) -> float:
    """Divergencia Jensen-Shannon de macro-zonas entre últimos 7d y 28d previos."""
    p = w7[MZ_COLS].mean().fillna(0).to_numpy(dtype=float)
    q = w28[MZ_COLS].mean().fillna(0).to_numpy(dtype=float)
    if p.sum() <= 0 or q.sum() <= 0:
        return np.nan
    p = (p + 1e-6) / (p.sum() + 6e-6)
    q = (q + 1e-6) / (q.sum() + 6e-6)
    return float(jensenshannon(p, q))


def _racha_maxima_binaria(serie: pd.Series) -> int:
    """Calcula la racha consecutiva máxima de unos en una serie ordenada."""
    max_r = cur = 0
    for val in serie.fillna(0).astype(int):
        if val == 1:
            cur += 1
            if cur > max_r:
                max_r = cur
        else:
            cur = 0
    return int(max_r)


def construir_features_1b(df_fin: pd.DataFrame, gps: pd.DataFrame) -> pd.DataFrame:
    """Construye el dataset de hipótesis H1–H16 sin fuga temporal (< fecha_esperada)."""
    g = gps.copy()
    g["dia_dt"] = pd.to_datetime(g["dia"])
    g["dow"] = g["dia_dt"].dt.dayofweek  # 0=Lun .. 6=Dom
    g["es_feriado_evento"] = g["dia"].isin(FECHAS_FERIADOS_EVENTOS)
    g["es_quincena_fds"] = (
        g["dow"].isin([5, 6])
        | g["dia_dt"].dt.day.isin([14, 15, 16, 29, 30, 31])
    )
    g["detenido_con_senal"] = (
        (g["sin_reportes"] == 0)
        & (g["km_recorridos"].fillna(0) < 5.0)
        & (g["frac_mov"].fillna(0) < 0.05)
    ).astype(int)

    gps_por_unidad = {u: df_u.sort_values("dia_dt") for u, df_u in g.groupby("codigo_unidad")}

    base = df_fin[
        df_fin["target_observable"] & (df_fin["semana_iso"] >= MIN_SEMANA_GPS_OBJETIVO)
    ].copy()

    filas = []
    for _, row in base.iterrows():
        u = row["codigo_unidad"]
        t_cuota = row["fecha_esperada"]
        feat = row.to_dict()
        gu = gps_por_unidad.get(u)
        if gu is None:
            filas.append(feat)
            continue

        w28 = gu[(gu["dia_dt"] >= t_cuota - pd.Timedelta(days=28)) & (gu["dia_dt"] < t_cuota)]
        w14 = w28[w28["dia_dt"] >= t_cuota - pd.Timedelta(days=14)]
        w7 = w28[w28["dia_dt"] >= t_cuota - pd.Timedelta(days=7)]
        w2 = w28[w28["dia_dt"] >= t_cuota - pd.Timedelta(days=2)]

        s28 = w28[w28["sin_reportes"] == 0]
        s14 = w14[w14["sin_reportes"] == 0]
        s7 = w7[w7["sin_reportes"] == 0]
        s2 = w2[w2["sin_reportes"] == 0]

        if len(s28) < 5 or len(s7) < 2:
            filas.append(feat)
            continue

        km28_med = float(s28["km_recorridos"].mean())
        km7_med = float(s7["km_recorridos"].mean())

        # H1: Franjas horarias (mañana, tarde, noche, madrugada)
        for fr in ("manana", "tarde", "noche", "madrugada"):
            feat[f"h1_mov_{fr}_28d"] = float(s28[f"frac_mov_{fr}"].mean())
            feat[f"h1_share_{fr}_28d"] = float(s28[f"share_pts_{fr}"].mean())
        feat["h1_ratio_madrugada_vs_dia_28d"] = float(
            (s28["share_pts_madrugada"].mean() + 0.01)
            / (s28["share_pts_manana"].mean() + s28["share_pts_tarde"].mean() + 0.01)
        )

        # H2 y H14: Batería, desconexión y evasión
        feat["h2_bat_ext_min_28d"] = float(s28["bat_ext_min"].min())
        feat["h2_bat_int_min_28d"] = float(s28["bat_int_min"].min())
        feat["h2_dias_bat_baja_10_5v_28d"] = int((s28["bat_ext_min"] < 10.5).sum())
        feat["h2_offline_hrs_7d"] = float(w7["ev_offline_hrs"].sum())
        feat["h2_tiempo_ciego_7d"] = float(w7["sin_reportes"].mean())
        feat["h14_sin_gnss_frac_7d"] = float(s7["frac_sin_gnss"].mean())
        feat["h14_firma_evasion_7d"] = float(
            (s7["bat_ext_min"].lt(10.5).sum() + w7["ev_offline_cnt"].sum() + w7["sin_reportes"].sum())
        )

        # H3: Paradas prolongadas con señal activa y stop_duration
        feat["h3_dias_detenido_28d"] = int(w28["detenido_con_senal"].sum())
        feat["h3_racha_detenido_28d"] = _racha_maxima_binaria(w28["detenido_con_senal"])
        feat["h3_stop_hrs_dia_7d"] = float(s7["ev_stop_hrs"].mean())

        # H4: Brecha por cada día de la semana (0=Lun .. 6=Dom)
        for dow_idx, dow_name in enumerate(["lun", "mar", "mie", "jue", "vie", "sab", "dom"]):
            sub_d = s28[s28["dow"] == dow_idx]["km_recorridos"]
            feat[f"h4_km_{dow_name}_28d"] = float(sub_d.mean()) if len(sub_d) > 0 else np.nan
        km_fds = s28[s28["dow"].isin([4, 5, 6])]["km_recorridos"].mean()
        km_lab = s28[s28["dow"].isin([0, 1, 2, 3])]["km_recorridos"].mean()
        feat["h4_ratio_fds_vs_lab_28d"] = (
            float(km_fds / (km_lab + 1.0)) if pd.notna(km_fds) and pd.notna(km_lab) else np.nan
        )

        # H5: Prueba gemela de fechas clave agrupadas (quincenas/fds y feriados/eventos)
        sub_q = s28[s28["es_quincena_fds"]]["km_recorridos"]
        sub_f = s28[s28["es_feriado_evento"]]["km_recorridos"]
        feat["h5_aprov_quincena_fds"] = float(sub_q.mean() / (km28_med + 1.0)) if len(sub_q) > 0 else np.nan
        feat["h5_aprov_feriados_eventos"] = float(sub_f.mean() / (km28_med + 1.0)) if len(sub_f) > 0 else np.nan

        # H6A: Desempeño subóptimo (velocidades muy lentas y paradas en hora punta)
        feat["h6a_frac_vel_lenta_28d"] = float(s28["frac_vel_lenta_0_15"].mean())
        feat["h6a_frac_mov_pico_28d"] = float(s28["frac_mov_pico"].mean())
        feat["h6a_frac_lenta_pico_28d"] = float(s28["frac_lenta_pico"].mean())

        # H6B y H12: Mal uso y desgaste mecánico (por cada 100 km)
        km_tot_28 = max(float(s28["km_recorridos"].sum()), 10.0)
        km_tot_7 = max(float(s7["km_recorridos"].sum()), 10.0)
        bruscos_28 = float(s28["acel_brusca_cnt"].sum() + s28["freno_brusco_cnt"].sum() + s28["giro_brusco_cnt"].sum())
        bruscos_7 = float(s7["acel_brusca_cnt"].sum() + s7["freno_brusco_cnt"].sum() + s7["giro_brusco_cnt"].sum())
        feat["h6b_bruscos_por_100km_28d"] = 100.0 * bruscos_28 / km_tot_28
        feat["h6b_bruscos_por_100km_7d"] = 100.0 * bruscos_7 / km_tot_7
        feat["h6b_overspeed_por_100km_28d"] = 100.0 * float(s28["ev_overspeed"].sum()) / km_tot_28
        feat["h6b_frac_vel_alta90_28d"] = float(s28["frac_vel_alta_90"].mean())
        feat["h12_mal_uso_noche_por_100km_28d"] = 100.0 * float(s28["mal_uso_noche_cnt"].sum()) / km_tot_28

        # H7: Geocercas y salidas de Lima
        feat["h7_zone_out_dia_28d"] = float(s28["ev_zone_out"].mean())
        feat["h7_salidas_lima_28d"] = int(s28["ev_out_lima"].sum())

        # H8 y H11: Macro-zonas, entropía y desplazamiento espacio-temporal
        for mz in MZ_COLS:
            feat[f"h8_{mz}_28d"] = float(s28[mz].mean())
        feat["h8_celdas_unicas_med_28d"] = float(s28["n_celdas_unicas"].mean())
        feat["h11_js_cambio_zona_7d_vs_28d"] = _js_macrozona(s7, s28)

        # Macro-zona dominante del periodo 28d (para prueba directa Chi-cuadrado)
        mz_valid = s28["macrozona_dominante"].dropna()
        feat["macrozona_dom_28d"] = mz_valid.mode().iloc[0] if not mz_valid.empty else "Desconocida"

        # H15: Efecto víspera (t-2 y t-1)
        if not s2.empty:
            feat["h15_ratio_km_vispera"] = float(s2["km_recorridos"].mean() / (km28_med + 1.0))
            feat["h15_mov_vispera"] = float(s2["frac_mov"].mean())
        else:
            feat["h15_ratio_km_vispera"] = np.nan
            feat["h15_mov_vispera"] = np.nan

        # H10 y H16: Interacciones compuestas
        tasa_atraso = feat.get("fin_tasa_atraso_prev", np.nan)
        feat["h10_parada_x_bat_baja"] = float(feat["h3_racha_detenido_28d"] * (feat["h2_dias_bat_baja_10_5v_28d"] + 1))
        feat["h10_lenta_pico_x_nocturno"] = float(feat["h6a_frac_lenta_pico_28d"] * feat["h1_share_madrugada_28d"])
        if pd.notna(tasa_atraso):
            feat["h16_atraso_x_caida_km"] = float((tasa_atraso + 0.05) * max(1.5 - (km7_med / (km28_med + 1.0)), 0.0))
        else:
            feat["h16_atraso_x_caida_km"] = np.nan

        filas.append(feat)

    out = pd.DataFrame(filas)
    FEATURES_1B_PATH.parent.mkdir(parents=True, exist_ok=True)
    out.to_parquet(FEATURES_1B_PATH, index=False)
    print(f"Guardado {FEATURES_1B_PATH}: {out.shape}")
    return out


def main() -> None:
    pagos = pd.read_parquet(PAGOS_HISTORIA_PATH)
    gps = pd.read_parquet(GPS_AVANZADO_PATH)
    df_fin = construir_features_financieras_previas(pagos)
    construir_features_1b(df_fin, gps)


if __name__ == "__main__":
    main()
