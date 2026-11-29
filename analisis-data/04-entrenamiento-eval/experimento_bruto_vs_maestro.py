"""Experimento comparativo: arquitecturas robustas sobre variables brutas (64+) vs depuradas."""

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

from src.pipeline_ia.config_modelo import RANDOM_SEED, RAW_1B_PATH
from arquitecturas_robustas import (
    GPS_AVZ_PATH,
    _entrenar_multimodal,
    _rank_norm,
    _recall_top_k,
    _set_seeds,
    construir_tensores_28d,
)

REPORTE_BRUTO_PATH = ROOT / "analisis-data/04-entrenamiento-eval/REPORTE_BRUTO_VS_DEPURADO.md"


def main() -> None:
    _set_seeds()
    df_1b = pd.read_parquet(RAW_1B_PATH)
    df_1b["ruta_desviacion_ritmo_U"] = (df_1b["h5_aprov_quincena_fds"].fillna(1.0) - 1.0).abs()
    if "h5_aprov_feriados_eventos" in df_1b:
        df_1b["h5_aprov_feriados_eventos"] = df_1b["h5_aprov_feriados_eventos"].fillna(1.0)
    df_1b["macrozona_dom_28d"] = df_1b["macrozona_dom_28d"].fillna("Desconocida").astype(str)

    gps = pd.read_parquet(GPS_AVZ_PATH)
    X_seq_all = construir_tensores_28d(df_1b, gps)

    cols_num = [
        c for c in df_1b.columns
        if pd.api.types.is_numeric_dtype(df_1b[c])
        and c not in ("num_cuota", "semana_iso", "target_observable", "atraso_7d_o_mas")
    ]
    cols_cat = cols_num + ["macrozona_dom_28d"]

    filas = []
    t0 = time.perf_counter()

    for sem_val in [39, 40, 41, 42, 43]:
        idx_tr = (df_1b["semana_iso"] < sem_val).to_numpy()
        idx_va = (df_1b["semana_iso"] == sem_val).to_numpy()
        tr = df_1b[idx_tr]
        va = df_1b[idx_va]
        y_tr = tr["atraso_7d_o_mas"].to_numpy(int)
        y_va = va["atraso_7d_o_mas"].to_numpy(int)
        mask_mn = (va["fin_tasa_atraso_prev"].fillna(0) == 0).to_numpy()

        m_cat = CatBoostClassifier(
            iterations=450, depth=6, learning_rate=0.035, l2_leaf_reg=6.0,
            cat_features=["macrozona_dom_28d"], verbose=0, random_seed=RANDOM_SEED
        ).fit(tr[cols_cat], y_tr)
        p_cat = m_cat.predict_proba(va[cols_cat])[:, 1]

        m_xgb = XGBClassifier(
            n_estimators=300, max_depth=4, learning_rate=0.03, subsample=0.85,
            colsample_bytree=0.8, reg_alpha=1.5, reg_lambda=6.0, eval_metric="logloss",
            random_state=RANDOM_SEED, n_jobs=-1
        ).fit(tr[cols_num], y_tr)
        p_xgb = m_xgb.predict_proba(va[cols_num])[:, 1]

        p_nn = _entrenar_multimodal(
            X_seq_all[idx_tr], tr[cols_num].to_numpy(np.float32), y_tr,
            X_seq_all[idx_va], va[cols_num].to_numpy(np.float32),
        )

        p_ens = 0.40 * _rank_norm(p_cat) + 0.40 * _rank_norm(p_xgb) + 0.20 * _rank_norm(p_nn)

        for nom, sc in [
            ("CatBoost Bruto (65 vars)", p_cat),
            ("XGBoost Bruto (64 vars)", p_xgb),
            ("Red Multimodal Bruta (64 vars + 28d)", p_nn),
            ("Ensamble Bruto (Cat+XGB+CNN)", p_ens),
        ]:
            ef, cap = _recall_top_k(y_va, sc)
            ef_mn, _ = _recall_top_k(y_va[mask_mn], sc[mask_mn]) if y_va[mask_mn].sum() > 0 else (0.0, 0.0)
            filas.append({
                "semana_iso": sem_val,
                "modelo": nom,
                "efectividad_top20": ef,
                "captura_abs": cap,
                "auc": float(roc_auc_score(y_va, sc)),
                "pr_auc": float(average_precision_score(y_va, sc)),
                "efect_al_dia": ef_mn,
                "auc_al_dia": float(roc_auc_score(y_va[mask_mn], sc[mask_mn])) if y_va[mask_mn].sum() > 0 else np.nan,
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
        "# Comparativa sobre variables brutas (sin filtrar) frente a depuradas",
        "",
        f"Evaluado en rolling-origin (`semanas 39 a 43`) en `{dur:.1f} s` usando todas las `{len(cols_cat)}` variables brutas + tensor diario de `28` días.",
        "",
        resumen.to_markdown(index=False),
    ]
    REPORTE_BRUTO_PATH.write_text("\n".join(lineas), encoding="utf-8")
    print(resumen.to_string(index=False))


if __name__ == "__main__":
    main()
