"""Evaluación del Ensamble Unificado: Micro-dinámica + Z-scores + CatBoost + XGBoost + CNN-BiGRU."""

from __future__ import annotations

import sys
import time
from pathlib import Path

import numpy as np
import pandas as pd
from catboost import CatBoostClassifier
from sklearn.metrics import average_precision_score, roc_auc_score
from xgboost import XGBClassifier

ROOT = Path(__file__).resolve().parents[2]
sys.path.append(str(ROOT))
sys.path.append(str(ROOT / "analisis-data/04-entrenamiento-eval"))

from src.pipeline_ia.config_modelo import COLS_5_PAGOS, MAESTRO_PATH, PAGOS_HIST_PATH, RANDOM_SEED
from arquitecturas_robustas import (
    GPS_AVZ_PATH,
    _entrenar_multimodal,
    _rank_norm,
    _recall_top_k,
    _set_seeds,
    construir_tensores_28d,
)
from pipeline_cascada_alto_impacto import MICRO_PATH, _enriquecer_microdinamica

REPORTE_UNIF_PATH = ROOT / "analisis-data/04-entrenamiento-eval/REPORTE_ENSAMBLE_UNIFICADO.md"


def main() -> None:
    _set_seeds()
    t0 = time.perf_counter()
    df = pd.read_parquet(MAESTRO_PATH)
    df["ruta_desviacion_ritmo_U"] = (df["ruta_ritmo_km_semanal_frente_a_mes"] - 1.0).abs()
    df["taxeo_aprovechamiento_feriados_28d"] = df["taxeo_aprovechamiento_feriados_28d"].fillna(1.0)
    df["ruta_macrozona_dominante_28d"] = df["ruta_macrozona_dominante_28d"].fillna("Desconocida").astype(str)

    gps = pd.read_parquet(GPS_AVZ_PATH)
    micro = pd.read_parquet(MICRO_PATH)
    pagos = pd.read_parquet(PAGOS_HIST_PATH)
    df_enr = _enriquecer_microdinamica(df, gps, micro, pagos)
    X_seq_all = construir_tensores_28d(df_enr, gps)

    cols_num = [
        c for c in df_enr.columns
        if pd.api.types.is_numeric_dtype(df_enr[c])
        and c not in ("num_cuota", "semana_iso", "target_observable", "atraso_7d_o_mas")
    ]
    cols_cat = cols_num + ["ruta_macrozona_dominante_28d"]
    cols_sin_mora = [c for c in cols_cat if c not in ("leasing_tasa_incumplimiento_previo", "leasing_atrasos_ultimas_2_cuotas")]

    filas = []
    for sem_val in [39, 40, 41, 42, 43]:
        idx_tr = (df_enr["semana_iso"] < sem_val).to_numpy()
        idx_va = (df_enr["semana_iso"] == sem_val).to_numpy()
        tr = df_enr[idx_tr]
        va = df_enr[idx_va]
        y_tr = tr["atraso_7d_o_mas"].to_numpy(int)
        y_va = va["atraso_7d_o_mas"].to_numpy(int)
        mask_tr_mn = (tr["leasing_tasa_incumplimiento_previo"].fillna(0) == 0).to_numpy()
        mask_va_mn = (va["leasing_tasa_incumplimiento_previo"].fillna(0) == 0).to_numpy()

        m_fin = CatBoostClassifier(iterations=250, depth=4, learning_rate=0.04, verbose=0, random_seed=RANDOM_SEED).fit(tr[COLS_5_PAGOS], y_tr)
        p_fin = m_fin.predict_proba(va[COLS_5_PAGOS])[:, 1]

        m_cat = CatBoostClassifier(iterations=450, depth=6, learning_rate=0.035, l2_leaf_reg=6.0, cat_features=["ruta_macrozona_dominante_28d"], verbose=0, random_seed=RANDOM_SEED).fit(tr[cols_cat], y_tr)
        p_cat = m_cat.predict_proba(va[cols_cat])[:, 1]

        m_xgb = XGBClassifier(n_estimators=300, max_depth=4, learning_rate=0.03, subsample=0.85, colsample_bytree=0.8, reg_alpha=1.5, reg_lambda=6.0, eval_metric="logloss", random_state=RANDOM_SEED, n_jobs=-1).fit(tr[cols_num], y_tr)
        p_xgb = m_xgb.predict_proba(va[cols_num])[:, 1]

        p_nn = _entrenar_multimodal(
            X_seq_all[idx_tr], tr[cols_num].to_numpy(np.float32), y_tr,
            X_seq_all[idx_va], va[cols_num].to_numpy(np.float32),
        )

        # Mezcla probabilística directa (preserva confianza extrema de probabilidades)
        p_unif = 0.45 * p_cat + 0.35 * p_xgb + 0.20 * p_nn
        if mask_tr_mn.sum() >= 60 and y_tr[mask_tr_mn].sum() >= 10:
            m_mn = CatBoostClassifier(iterations=350, depth=5, learning_rate=0.03, l2_leaf_reg=8.0, cat_features=["ruta_macrozona_dominante_28d"], verbose=0, random_seed=RANDOM_SEED).fit(
                tr.loc[mask_tr_mn, cols_sin_mora], y_tr[mask_tr_mn]
            )
            p_mn = m_mn.predict_proba(va.loc[mask_va_mn, cols_sin_mora])[:, 1]
            p_unif_esp = p_unif.copy()
            p_unif_esp[mask_va_mn] = 0.55 * p_unif[mask_va_mn] + 0.45 * p_mn
        else:
            p_unif_esp = p_unif

        for nom, sc in [
            ("0. Baseline Solo Pagos", p_fin),
            ("1. Ensamble Unificado (Cat+XGB+CNN)", p_unif),
            ("2. Ensamble Unificado + Especialista Al día", p_unif_esp),
        ]:
            ef, cap = _recall_top_k(y_va, sc)
            ef_mn, _ = _recall_top_k(y_va[mask_va_mn], sc[mask_va_mn]) if y_va[mask_va_mn].sum() > 0 else (0.0, 0.0)
            filas.append({
                "semana_iso": sem_val,
                "modelo": nom,
                "efectividad_top20": ef,
                "captura_abs": cap,
                "auc": float(roc_auc_score(y_va, sc)),
                "pr_auc": float(average_precision_score(y_va, sc)),
                "efect_al_dia": ef_mn,
                "auc_al_dia": float(roc_auc_score(y_va[mask_va_mn], sc[mask_va_mn])) if y_va[mask_va_mn].sum() > 0 else np.nan,
            })

    res_df = pd.DataFrame(filas)
    resumen = res_df.groupby("modelo", sort=False).agg(
        Efectividad_Top20_media=("efectividad_top20", lambda s: f"{100 * s.mean():.2f} %"),
        Captura_abs_media=("captura_abs", lambda s: f"{100 * s.mean():.2f} %"),
        AUC_medio=("auc", lambda s: round(float(s.mean()), 4)),
        PR_AUC_medio=("pr_auc", lambda s: round(float(s.mean()), 4)),
        Efect_Top20_AlDia=("efect_al_dia", lambda s: f"{100 * s.mean():.2f} %"),
        AUC_AlDia_medio=("auc_al_dia", lambda s: round(float(s.mean()), 4)),
    ).reset_index()

    dur = time.perf_counter() - t0
    lineas = [
        "# Evaluación del Ensamble Unificado (Micro-dinámica + CatBoost + XGBoost + CNN-BiGRU)",
        "",
        f"Evaluado en rolling-origin (`semanas 39` a `43`) en `{dur:.1f} s`.",
        "",
        resumen.to_markdown(index=False),
    ]
    REPORTE_UNIF_PATH.write_text("\n".join(lineas), encoding="utf-8")
    print(resumen.to_string(index=False))


if __name__ == "__main__":
    main()
