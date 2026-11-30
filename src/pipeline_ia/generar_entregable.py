"""Genera el entregable oficial de Millennium (codigo_cliente,fecha_corte,probabilidad).

Entrena los modelos del Bloque 1 estrictamente hasta la semana 41 (sin tocar 42-43)
y calcula las probabilidades para los 492 clientes de pagos_evaluacion.parquet al
corte del 2026-11-01 usando unicamente historia previa, sin modificar el dataset
interno completo (bloque1_salidas_completas.*).
"""

from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import pandas as pd
from catboost import CatBoostClassifier
from xgboost import XGBClassifier

ROOT = Path(__file__).resolve().parents[2]
sys.path.append(str(ROOT))
sys.path.append(str(ROOT / "analisis-data/04-entrenamiento-eval"))

from src.pipeline_ia.config_modelo import MAESTRO_PATH, PAGOS_HIST_PATH, RANDOM_SEED
from pipeline_cascada_alto_impacto import GPS_AVZ_PATH, MICRO_PATH, _enriquecer_microdinamica

PAGOS_EVAL_PATH = ROOT / "data/processed/pagos_evaluacion.parquet"
OUT_ENTREGABLE = ROOT / "data/processed/entregable_millennium_2026-11-01.csv"
FECHA_CORTE_STR = "2026-11-01"
FECHA_CORTE = pd.Timestamp(FECHA_CORTE_STR)


def _features_para_evaluacion(
    ev: pd.DataFrame, pagos: pd.DataFrame, gps: pd.DataFrame, micro: pd.DataFrame
) -> pd.DataFrame:
    """Construye el vector causal de entrada para cuotas futuras al corte 2026-11-01."""
    # Tomar una fila representativa por cliente/unidad con su proxima fecha_esperada
    base = (
        ev.sort_values(["codigo_cliente", "fecha_esperada"])
        .groupby("codigo_cliente", as_index=False)
        .first()[["codigo_cliente", "codigo_unidad", "num_cuota", "fecha_esperada", "semana_iso"]]
    )

    pagos_s = pagos.sort_values(["codigo_cliente", "num_cuota"]).copy()
    pagos_s["fecha_completado_dt"] = pd.to_datetime(pagos_s["fecha_completado"])
    pagos_por_cli = {c: gc for c, gc in pagos_s.groupby("codigo_cliente")}

    g = gps.copy()
    g["dia_dt"] = pd.to_datetime(g["dia"])
    gps_por_unidad = {u: gu.sort_values("dia_dt") for u, gu in g.groupby("codigo_unidad")}

    filas = []
    for row in base.itertuples():
        c = row.codigo_cliente
        u = row.codigo_unidad
        t_corte = FECHA_CORTE
        gc = pagos_por_cli.get(c)

        d: dict[str, object] = {
            "codigo_cliente": c,
            "codigo_unidad": u,
            "num_cuota": int(row.num_cuota),
            "fecha_esperada": row.fecha_esperada,
            "semana_iso": int(row.semana_iso),
        }

        # Historial financiero hasta el corte
        if gc is not None and not gc.empty:
            obs = gc[gc["target_observable"]]
            d["leasing_demora_media_primer_pago_dias"] = float(gc["dias_hasta_primer_pago"].dropna().mean()) if gc["dias_hasta_primer_pago"].notna().any() else 0.0
            d["leasing_irregularidad_dias_pago"] = float(gc["dias_hasta_primer_pago"].dropna().std(ddof=0)) if gc["dias_hasta_primer_pago"].notna().sum() > 1 else 0.0
            d["leasing_tasa_incumplimiento_previo"] = float(obs["atraso_7d_o_mas"].mean()) if len(obs) > 0 else 0.0
            d["leasing_atrasos_ultimas_2_cuotas"] = float(obs.tail(2)["atraso_7d_o_mas"].sum()) if len(obs) > 0 else 0.0
            d["leasing_cuotas_fraccionadas_recientes"] = float(gc.tail(2)["es_fraccionada"].sum())
            d["leasing_numero_cuota_contrato"] = float(row.num_cuota)
            d["leasing_semanas_historial"] = float(len(gc))
            ult = gc.iloc[-1]
            d["impaga_al_momento_prev"] = int(pd.isna(ult["fecha_completado_dt"]) or ult["fecha_completado_dt"] >= t_corte)
        else:
            d.update({
                "leasing_demora_media_primer_pago_dias": 0.0,
                "leasing_irregularidad_dias_pago": 0.0,
                "leasing_tasa_incumplimiento_previo": 0.0,
                "leasing_atrasos_ultimas_2_cuotas": 0.0,
                "leasing_cuotas_fraccionadas_recientes": 0.0,
                "leasing_numero_cuota_contrato": float(row.num_cuota),
                "leasing_semanas_historial": 0.0,
                "impaga_al_momento_prev": 0,
            })

        # Telemetria 28d y 7d hasta 2026-11-01
        gu = gps_por_unidad.get(u)
        if gu is not None:
            w28 = gu[(gu["dia_dt"] >= t_corte - pd.Timedelta(days=28)) & (gu["dia_dt"] <= t_corte) & (gu["sin_reportes"] == 0)]
            w7 = w28[w28["dia_dt"] >= t_corte - pd.Timedelta(days=7)]
            w2 = w28[w28["dia_dt"] >= t_corte - pd.Timedelta(days=2)]

            km28 = float(w28["km_recorridos"].mean()) if len(w28) > 0 else 0.0
            km7 = float(w7["km_recorridos"].mean()) if len(w7) > 0 else km28
            mov28 = float(w28["frac_mov"].mean()) if len(w28) > 0 else 0.0
            mov7 = float(w7["frac_mov"].mean()) if len(w7) > 0 else mov28

            d["taxeo_predominio_madrugada_sobre_dia_28d"] = float(w28["frac_mov_madrugada"].mean() / (w28["frac_mov_manana"].mean() + 1e-4)) if len(w28) > 0 else 0.0
            d["taxeo_porcentaje_manejo_madrugada_28d"] = float(w28["frac_mov_madrugada"].mean()) if len(w28) > 0 else 0.0
            d["taxeo_actividad_madrugada_28d"] = float(w28["share_pts_madrugada"].mean()) if len(w28) > 0 else 0.0
            d["taxeo_porcentaje_turno_manana_28d"] = float(w28["frac_mov_manana"].mean()) if len(w28) > 0 else 0.0
            d["taxeo_porcentaje_turno_tarde_28d"] = float(w28["frac_mov_tarde"].mean()) if len(w28) > 0 else 0.0
            dom = w28[w28["dia_dt"].dt.dayofweek == 6]
            d["taxeo_recorrido_medio_domingos_28d"] = float(dom["km_recorridos"].mean()) if len(dom) > 0 else km28
            d["taxeo_aprovechamiento_feriados_28d"] = 1.0
            d["taxeo_impulso_kilometraje_vispera_cuota"] = float((w2["km_recorridos"].mean() + 1.0) / (km28 + 1.0)) if len(w2) > 0 else 1.0
            d["taxeo_porcentaje_trafico_lento_28d"] = float(w28["frac_vel_lenta_0_15"].mean()) if len(w28) > 0 else 0.0
            d["taxeo_trafico_hora_punta_y_madrugada"] = float(w28["frac_lenta_pico"].mean()) if len(w28) > 0 else 0.0

            d["ruta_diferencia_km_ultima_semana_vs_mes"] = km7 - km28
            d["ruta_ritmo_km_semanal_frente_a_mes"] = float((km7 + 1.0) / (km28 + 1.0))
            d["ruta_desviacion_ritmo_U"] = abs(float(d["ruta_ritmo_km_semanal_frente_a_mes"]) - 1.0)
            d["ruta_tendencia_diaria_km_28d"] = 0.0
            d["ruta_variabilidad_diaria_km_28d"] = float(w28["km_recorridos"].std(ddof=0)) if len(w28) > 1 else 0.0
            d["ruta_kilometraje_acumulado_28d"] = float(w28["km_recorridos"].sum()) if len(w28) > 0 else 0.0
            d["ruta_variacion_movimiento_7d_vs_28d"] = mov7 - mov28
            d["ruta_tiempo_zona_lima_norte_28d"] = float(w28["share_mz_Norte"].mean()) if len(w28) > 0 else 0.0
            d["ruta_tiempo_zona_lima_centro_28d"] = float(w28["share_mz_Centro"].mean()) if len(w28) > 0 else 0.0
            d["ruta_tiempo_zona_callao_oeste_28d"] = float(w28["share_mz_Oeste_Callao"].mean()) if len(w28) > 0 else 0.0
            d["ruta_cambio_zonas_ultima_semana"] = float(w7["ev_zone_out"].mean()) if len(w7) > 0 else 0.0
            mz = w28["macrozona_dominante"].dropna().mode() if len(w28) > 0 else pd.Series([], dtype=str)
            d["ruta_macrozona_dominante_28d"] = str(mz.iloc[0]) if len(mz) > 0 else "Desconocida"

            d["mecanica_voltaje_min_bateria_principal_28d"] = float(w28["bat_ext_min"].min()) if len(w28) > 0 else 12.0
            d["mecanica_voltaje_min_bateria_respaldo_28d"] = float(w28["bat_int_min"].min()) if len(w28) > 0 else 3.8
            d["mecanica_dias_bateria_baja_28d"] = float((w28["bat_ext_min"] < 10.5).sum()) if len(w28) > 0 else 0.0
            km_tot = max(float(w28["km_recorridos"].sum()), 1.0)
            d["mecanica_desgaste_nocturno_por_100km_28d"] = float(w28["mal_uso_noche_cnt"].sum() / (km_tot / 100.0)) if len(w28) > 0 else 0.0
            d["mecanica_alertas_telemetria_diarias_7d"] = float((w7["ev_offline_cnt"] + w7["ev_stop_cnt"]).mean()) if len(w7) > 0 else 0.0
            d["riesgo_mora_por_bajo_recorrido"] = float(d["leasing_tasa_incumplimiento_previo"]) * max(0.0, 1.0 - float(d["ruta_ritmo_km_semanal_frente_a_mes"]))
            d["riesgo_mora_con_desaceleracion_vehiculo"] = float(d["leasing_tasa_incumplimiento_previo"]) * max(0.0, -float(d["ruta_diferencia_km_ultima_semana_vs_mes"]))
        else:
            d["ruta_macrozona_dominante_28d"] = "Desconocida"

        filas.append(d)

    df_ev = pd.DataFrame(filas)
    df_ev["fecha_esperada"] = pd.to_datetime(FECHA_CORTE_STR)
    df_ev = _enriquecer_microdinamica(df_ev, gps, micro, pagos)
    return df_ev


def _agregar_impaga_previa(df: pd.DataFrame, pagos: pd.DataFrame) -> pd.Series:
    pagos_s = pagos.sort_values(["codigo_cliente", "num_cuota"]).copy()
    pagos_s["fecha_completado_dt"] = pd.to_datetime(pagos_s["fecha_completado"])
    por_cli = {c: gc for c, gc in pagos_s.groupby("codigo_cliente")}
    res = []
    for row in df.itertuples():
        gc = por_cli.get(row.codigo_cliente)
        t_cuota = pd.Timestamp(row.fecha_esperada)
        if gc is None or row.num_cuota <= 1:
            res.append(0)
            continue
        prev = gc[gc["num_cuota"] == row.num_cuota - 1]
        if prev.empty:
            res.append(0)
            continue
        fc = prev.iloc[0]["fecha_completado_dt"]
        res.append(int(pd.isna(fc) or fc >= t_cuota))
    return pd.Series(res, index=df.index, name="impaga_al_momento_prev")


def main() -> None:
    df_maestro = pd.read_parquet(MAESTRO_PATH)
    df_maestro["ruta_desviacion_ritmo_U"] = (df_maestro["ruta_ritmo_km_semanal_frente_a_mes"] - 1.0).abs()
    df_maestro["taxeo_aprovechamiento_feriados_28d"] = df_maestro["taxeo_aprovechamiento_feriados_28d"].fillna(1.0)
    df_maestro["ruta_macrozona_dominante_28d"] = df_maestro["ruta_macrozona_dominante_28d"].fillna("Desconocida").astype(str)

    gps = pd.read_parquet(GPS_AVZ_PATH)
    micro = pd.read_parquet(MICRO_PATH)
    pagos = pd.read_parquet(PAGOS_HIST_PATH)
    ev = pd.read_parquet(PAGOS_EVAL_PATH)

    df_tr = _enriquecer_microdinamica(df_maestro, gps, micro, pagos)
    df_tr["impaga_al_momento_prev"] = _agregar_impaga_previa(df_tr, pagos)
    df_tr = df_tr[df_tr["semana_iso"] <= 41].copy()

    df_ev = _features_para_evaluacion(ev, pagos, gps, micro)
    for col in df_tr.columns:
        if col not in df_ev.columns and col not in ("target_observable", "atraso_7d_o_mas"):
            df_ev[col] = np.nan

    cols_excluir = {"codigo_cliente", "codigo_unidad", "num_cuota", "fecha_esperada", "semana_iso", "target_observable", "atraso_7d_o_mas"}
    cols_num = [c for c in df_tr.columns if c not in cols_excluir and pd.api.types.is_numeric_dtype(df_tr[c])]
    cols_cat = cols_num + ["ruta_macrozona_dominante_28d"]
    cols_sin_mora = [c for c in cols_cat if c not in ("leasing_tasa_incumplimiento_previo", "leasing_atrasos_ultimas_2_cuotas")]

    y_tr = df_tr["atraso_7d_o_mas"].to_numpy(int)
    mask_tr_mn = (df_tr["leasing_tasa_incumplimiento_previo"].fillna(0) == 0).to_numpy()
    mask_ev_mn = (df_ev["leasing_tasa_incumplimiento_previo"].fillna(0) == 0).to_numpy()

    m_cat = CatBoostClassifier(
        iterations=450, depth=6, learning_rate=0.035, l2_leaf_reg=6.0,
        cat_features=["ruta_macrozona_dominante_28d"], verbose=0, random_seed=RANDOM_SEED,
    ).fit(df_tr[cols_cat], y_tr)
    p_cat = m_cat.predict_proba(df_ev[cols_cat])[:, 1]

    m_xgb = XGBClassifier(
        n_estimators=300, max_depth=4, learning_rate=0.03,
        subsample=0.85, colsample_bytree=0.8, reg_alpha=1.5, reg_lambda=6.0,
        eval_metric="logloss", random_seed=RANDOM_SEED, n_jobs=-1,
    ).fit(df_tr[cols_num], y_tr)
    p_xgb = m_xgb.predict_proba(df_ev[cols_num])[:, 1]

    p_rob = 0.55 * p_cat + 0.45 * p_xgb
    p_final = p_rob.copy()
    m_mn = CatBoostClassifier(
        iterations=350, depth=5, learning_rate=0.03, l2_leaf_reg=8.0,
        cat_features=["ruta_macrozona_dominante_28d"], verbose=0, random_seed=RANDOM_SEED,
    ).fit(df_tr.loc[mask_tr_mn, cols_sin_mora], y_tr[mask_tr_mn])
    p_mn = m_mn.predict_proba(df_ev.loc[mask_ev_mn, cols_sin_mora])[:, 1]
    p_final[mask_ev_mn] = 0.55 * p_rob[mask_ev_mn] + 0.45 * p_mn

    entregable = pd.DataFrame({
        "codigo_cliente": df_ev["codigo_cliente"].astype(str),
        "fecha_corte": FECHA_CORTE_STR,
        "probabilidad": np.round(np.clip(p_final, 0.0, 1.0), 4),
    }).sort_values("codigo_cliente").reset_index(drop=True)

    OUT_ENTREGABLE.parent.mkdir(parents=True, exist_ok=True)
    entregable.to_csv(OUT_ENTREGABLE, index=False)
    print(f"Exportado entregable oficial: {OUT_ENTREGABLE} ({len(entregable)} clientes)")
    print(entregable.head(5).to_string(index=False))


if __name__ == "__main__":
    main()
