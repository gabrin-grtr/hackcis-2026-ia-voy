"""Exportación integral de salidas, métricas estadísticas y variables del Bloque 1.

Genera un artefacto unificado (Parquet y CSV) sin excluir ninguna variable
preprocesada ni métrica de evaluación, listo para ser consumido por el Bloque 2
(motor de cobranza) o para iterar y mejorar los modelos del Bloque 1.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from catboost import CatBoostClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import average_precision_score, roc_auc_score
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import SplineTransformer, StandardScaler
from xgboost import XGBClassifier

ROOT = Path(__file__).resolve().parents[2]
sys.path.append(str(ROOT))
sys.path.append(str(ROOT / "analisis-data/04-entrenamiento-eval"))

from src.pipeline_ia.config_modelo import (
    COLS_15_COMPACTAS,
    COLS_5_PAGOS,
    MAESTRO_PATH,
    PAGOS_HIST_PATH,
    RAW_1B_PATH,
    RANDOM_SEED,
)
from pipeline_cascada_alto_impacto import GPS_AVZ_PATH, MICRO_PATH, _enriquecer_microdinamica

OUT_PARQUET = ROOT / "data/processed/bloque1_salidas_completas.parquet"
OUT_CSV = ROOT / "data/processed/bloque1_salidas_completas.csv"
OUT_METRICS = ROOT / "data/processed/bloque1_metricas_resumen.json"


def _agregar_impaga_previa(df: pd.DataFrame, pagos: pd.DataFrame) -> pd.Series:
    """Calcula punto en el tiempo si la cuota inmediata anterior estaba impaga antes de fecha_esperada."""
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


def _recall_top_k(y_true: np.ndarray, y_score: np.ndarray, frac: float = 0.20) -> tuple[float, float, int, int]:
    n_top = max(int(np.ceil(len(y_true) * frac)), 1)
    idx_top = np.argsort(-y_score)[:n_top]
    tot_pos = max(int(y_true.sum()), 1)
    hits = int(y_true[idx_top].sum())
    techo = min(n_top, tot_pos) / tot_pos
    cap_abs = float(hits / tot_pos)
    return cap_abs / techo, cap_abs, hits, n_top


def main() -> None:
    df_maestro = pd.read_parquet(MAESTRO_PATH)
    df_maestro["ruta_desviacion_ritmo_U"] = (df_maestro["ruta_ritmo_km_semanal_frente_a_mes"] - 1.0).abs()
    df_maestro["taxeo_aprovechamiento_feriados_28d"] = df_maestro["taxeo_aprovechamiento_feriados_28d"].fillna(1.0)
    df_maestro["ruta_macrozona_dominante_28d"] = df_maestro["ruta_macrozona_dominante_28d"].fillna("Desconocida").astype(str)

    gps = pd.read_parquet(GPS_AVZ_PATH)
    micro = pd.read_parquet(MICRO_PATH)
    pagos = pd.read_parquet(PAGOS_HIST_PATH)

    # 1. Enriquecimiento con micro-dinamica, z-scores por unidad y saldo previo
    df_enr = _enriquecer_microdinamica(df_maestro, gps, micro, pagos)
    df_enr["impaga_al_momento_prev"] = _agregar_impaga_previa(df_enr, pagos)

    # 2. Unir todas las variables granulares de eda_features_1b sin excluir ninguna
    df_1b = pd.read_parquet(RAW_1B_PATH)
    llaves = ["codigo_cliente", "codigo_unidad", "num_cuota"]
    cols_extra_1b = [c for c in df_1b.columns if c not in df_enr.columns]
    df_todo = df_enr.merge(df_1b[llaves + cols_extra_1b], on=llaves, how="left")

    # 3. Columnas de modelado (sobre features depuradas + microdinamica + impaga_prev)
    cols_excluir = set(llaves + ["fecha_esperada", "semana_iso", "target_observable", "atraso_7d_o_mas"] + cols_extra_1b)
    cols_num = [
        c for c in df_todo.columns
        if c not in cols_excluir and pd.api.types.is_numeric_dtype(df_todo[c])
    ]
    cols_cat = cols_num + ["ruta_macrozona_dominante_28d"]
    cols_sin_mora = [
        c for c in cols_cat
        if c not in ("leasing_tasa_incumplimiento_previo", "leasing_atrasos_ultimas_2_cuotas")
    ]

    # Inicializar columnas de salida del Bloque 1
    out_cols = [
        "stat_prob_lineal_15v",
        "stat_prob_splines_15v",
        "mod_prob_solo_pagos",
        "mod_prob_catboost_enriquecido",
        "mod_prob_xgboost_enriquecido",
        "mod_prob_robusto_ensamble",
        "mod_prob_especialista_al_dia",
        "mod_prob_final_bloque1",
    ]
    for col in out_cols:
        df_todo[col] = np.nan

    # 4. Entrenamiento estricto hasta semana 41 y validacion ciega en semanas 42-43
    idx_tr = (df_todo["semana_iso"] <= 41).to_numpy()
    idx_va = df_todo["semana_iso"].isin([42, 43]).to_numpy()
    tr = df_todo.loc[idx_tr]
    va = df_todo.loc[idx_va]
    y_tr = tr["atraso_7d_o_mas"].to_numpy(int)
    y_va = va["atraso_7d_o_mas"].to_numpy(int)
    mask_tr_mn = (tr["leasing_tasa_incumplimiento_previo"].fillna(0) == 0).to_numpy()
    mask_va_mn = (va["leasing_tasa_incumplimiento_previo"].fillna(0) == 0).to_numpy()

    # Modelos estadisticos simples (15 variables compactas)
    pipe_lin = Pipeline([
        ("imp", SimpleImputer(strategy="median")),
        ("sc", StandardScaler()),
        ("clf", LogisticRegression(C=0.3, max_iter=1000, random_state=RANDOM_SEED)),
    ]).fit(tr[COLS_15_COMPACTAS], y_tr)
    p_lin = pipe_lin.predict_proba(va[COLS_15_COMPACTAS])[:, 1]

    pipe_spl = Pipeline([
        ("imp", SimpleImputer(strategy="median")),
        ("spl", SplineTransformer(n_knots=4, degree=3)),
        ("sc", StandardScaler()),
        ("clf", LogisticRegression(C=0.2, max_iter=1000, random_state=RANDOM_SEED)),
    ]).fit(tr[COLS_15_COMPACTAS], y_tr)
    p_spl = pipe_spl.predict_proba(va[COLS_15_COMPACTAS])[:, 1]

    # Referencia solo pagos
    m_fin = CatBoostClassifier(
        iterations=250, depth=4, learning_rate=0.04, verbose=0, random_seed=RANDOM_SEED
    ).fit(tr[COLS_5_PAGOS], y_tr)
    p_fin = m_fin.predict_proba(va[COLS_5_PAGOS])[:, 1]

    # Modelos robustos enriquecidos
    m_cat = CatBoostClassifier(
        iterations=450, depth=6, learning_rate=0.035, l2_leaf_reg=6.0,
        cat_features=["ruta_macrozona_dominante_28d"], verbose=0, random_seed=RANDOM_SEED,
    ).fit(tr[cols_cat], y_tr)
    p_cat = m_cat.predict_proba(va[cols_cat])[:, 1]

    m_xgb = XGBClassifier(
        n_estimators=300, max_depth=4, learning_rate=0.03,
        subsample=0.85, colsample_bytree=0.8, reg_alpha=1.5, reg_lambda=6.0,
        eval_metric="logloss", random_state=RANDOM_SEED, n_jobs=-1,
    ).fit(tr[cols_num], y_tr)
    p_xgb = m_xgb.predict_proba(va[cols_num])[:, 1]

    p_rob = 0.55 * p_cat + 0.45 * p_xgb

    # Especialista en contratos al dia (mora nueva)
    p_esp = np.full(len(va), np.nan)
    p_final = p_rob.copy()
    if mask_tr_mn.sum() >= 60 and y_tr[mask_tr_mn].sum() >= 10:
        m_mn = CatBoostClassifier(
            iterations=350, depth=5, learning_rate=0.03, l2_leaf_reg=8.0,
            cat_features=["ruta_macrozona_dominante_28d"], verbose=0, random_seed=RANDOM_SEED,
        ).fit(tr.loc[mask_tr_mn, cols_sin_mora], y_tr[mask_tr_mn])
        p_mn = m_mn.predict_proba(va.loc[mask_va_mn, cols_sin_mora])[:, 1]
        p_esp[mask_va_mn] = p_mn
        p_final[mask_va_mn] = 0.55 * p_rob[mask_va_mn] + 0.45 * p_mn

    df_todo.loc[idx_va, "stat_prob_lineal_15v"] = p_lin
    df_todo.loc[idx_va, "stat_prob_splines_15v"] = p_spl
    df_todo.loc[idx_va, "mod_prob_solo_pagos"] = p_fin
    df_todo.loc[idx_va, "mod_prob_catboost_enriquecido"] = p_cat
    df_todo.loc[idx_va, "mod_prob_xgboost_enriquecido"] = p_xgb
    df_todo.loc[idx_va, "mod_prob_robusto_ensamble"] = p_rob
    df_todo.loc[idx_va, "mod_prob_especialista_al_dia"] = p_esp
    df_todo.loc[idx_va, "mod_prob_final_bloque1"] = p_final

    modelos_eval = [
        ("referencia_solo_pagos", p_fin),
        ("simple_lineal_15v", p_lin),
        ("simple_splines_15v", p_spl),
        ("robusto_ensamble", p_rob),
        ("final_bloque1_cascada", p_final),
    ]

    metricas_globales = []
    for nom, sc in modelos_eval:
        ef, cap, hits, n_top = _recall_top_k(y_va, sc)
        ef_mn, cap_mn, hits_mn, n_top_mn = _recall_top_k(y_va[mask_va_mn], sc[mask_va_mn])
        metricas_globales.append({
            "periodo": "semanas_42_43",
            "modelo": nom,
            "n_cuotas": int(len(y_va)),
            "cupo_top20": int(n_top),
            "atrasos_reales": int(y_va.sum()),
            "atrasos_capturados_top20": int(hits),
            "efectividad_techo": round(ef, 4),
            "captura_absoluta": round(cap, 4),
            "auc_roc": round(float(roc_auc_score(y_va, sc)), 4),
            "pr_auc": round(float(average_precision_score(y_va, sc)), 4),
            "al_dia_cuotas": int(mask_va_mn.sum()),
            "al_dia_atrasos_reales": int(y_va[mask_va_mn].sum()),
            "al_dia_capturados_top20": int(hits_mn),
            "al_dia_efectividad_techo": round(ef_mn, 4),
            "al_dia_auc_roc": round(float(roc_auc_score(y_va[mask_va_mn], sc[mask_va_mn])), 4),
        })

    metricas_semanales = []
    sems_va = va["semana_iso"].to_numpy()
    for sem_val in [42, 43]:
        m_s = sems_va == sem_val
        y_s = y_va[m_s]
        for nom, sc in modelos_eval:
            sc_s = sc[m_s]
            ef, cap, hits, n_top = _recall_top_k(y_s, sc_s)
            metricas_semanales.append({
                "semana_iso": int(sem_val),
                "modelo": nom,
                "n_cuotas": int(len(y_s)),
                "cupo_top20": int(n_top),
                "atrasos_reales": int(y_s.sum()),
                "atrasos_capturados_top20": int(hits),
                "efectividad_techo": round(ef, 4),
                "captura_absoluta": round(cap, 4),
                "auc_roc": round(float(roc_auc_score(y_s, sc_s)), 4),
                "pr_auc": round(float(average_precision_score(y_s, sc_s)), 4),
            })

    # 5. Variables operativas listas para el Bloque 2 (ranking semanal, cupo y nivel de riesgo)
    df_todo["carril_cliente"] = np.where(
        df_todo["leasing_tasa_incumplimiento_previo"].fillna(0) == 0,
        "Al dia",
        "Con mora previa",
    )
    df_todo["rank_semanal_pct"] = (
        df_todo.groupby("semana_iso")["mod_prob_final_bloque1"]
        .rank(pct=True, ascending=True)
        * 100.0
    )
    df_todo["top_20_alerta"] = (df_todo["rank_semanal_pct"] >= 80.0).astype(int)

    def _nivel(pct: float) -> str:
        if pd.isna(pct):
            return "Sin evaluacion OOS (entrenamiento <= 41)"
        if pct >= 90.0:
            return "Critico (Top 10 %)"
        if pct >= 80.0:
            return "Alto (Top 10-20 %)"
        if pct >= 60.0:
            return "Moderado (20-40 %)"
        return "Bajo (>40 %)"

    df_todo["nivel_riesgo_sugerido"] = df_todo["rank_semanal_pct"].map(_nivel)

    OUT_PARQUET.parent.mkdir(parents=True, exist_ok=True)
    df_todo.to_parquet(OUT_PARQUET, index=False)
    df_todo.to_csv(OUT_CSV, index=False)

    resumen = {
        "corte_entrenamiento": "semana_iso <= 41",
        "corte_validacion": "semana_iso in [42, 43]",
        "total_filas": int(len(df_todo)),
        "total_columnas": int(df_todo.shape[1]),
        "filas_entrenamiento_s36_41": int(idx_tr.sum()),
        "filas_con_prediccion_oos_s42_43": int(df_todo["mod_prob_final_bloque1"].notna().sum()),
        "metricas_globales_s42_43": metricas_globales,
        "metricas_semanales_s42_43": metricas_semanales,
    }
    OUT_METRICS.write_text(json.dumps(resumen, indent=2, ensure_ascii=False), encoding="utf-8")

    print(f"Exportado: {OUT_PARQUET} ({df_todo.shape[0]} filas x {df_todo.shape[1]} columnas)")
    print(f"Exportado: {OUT_CSV}")
    print(f"Exportado: {OUT_METRICS}")


if __name__ == "__main__":
    main()
