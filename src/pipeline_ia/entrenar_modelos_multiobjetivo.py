"""Entrena y evalúa modelos multiobjetivo (días de atraso, quiebre >=4d y auto-regularización <=3d).

Reutiliza el constructor oficial de features de `generar_entregable_cuotas.py` para evitar
duplicidad y garantizar consistencia estricta sin fugas temporales.
"""

from __future__ import annotations

import json
from pathlib import Path

import numpy as np
import pandas as pd
from catboost import CatBoostClassifier, CatBoostRegressor
from scipy.stats import spearmanr
from sklearn.metrics import log_loss, mean_absolute_error, mean_squared_error, roc_auc_score
from xgboost import XGBClassifier, XGBRegressor

from src.pipeline_ia.generar_entregable_cuotas import (
    GPS_AVZ_8NOV_PATH,
    MAESTRO_PATH,
    MICRO_8NOV_PATH,
    PAGOS_EVAL_PATH,
    PAGOS_HIST_PATH,
    PLANTILLA_PATH,
    RANDOM_SEED,
    _agregar_impaga_previa,
    _construir_features_cuotas,
    _enriquecer_microdinamica,
)

ROOT = Path(__file__).resolve().parents[2]
DATA_PROCESSED = ROOT / "data" / "processed"
OUT_CSV = DATA_PROCESSED / "predicciones_cuota_multiobjetivo.csv"
OUT_METRICS = DATA_PROCESSED / "multiobjetivo_metricas_eval.json"


def _recall_top_k(y_true: np.ndarray, y_score: np.ndarray, frac: float = 0.20) -> float:
    n_k = max(1, int(np.ceil(len(y_true) * frac)))
    top_idx = np.argsort(-y_score)[:n_k]
    total_pos = int(y_true.sum())
    return float(y_true[top_idx].sum() / total_pos) if total_pos > 0 else 0.0


def _preparar_datasets() -> tuple[pd.DataFrame, pd.DataFrame, list[str], list[str]]:
    pagos = pd.read_parquet(PAGOS_HIST_PATH)
    ev = pd.read_parquet(PAGOS_EVAL_PATH)
    gps = pd.read_parquet(GPS_AVZ_8NOV_PATH)
    micro = pd.read_parquet(MICRO_8NOV_PATH)
    tpl = pd.read_csv(PLANTILLA_PATH)

    df_maestro = pd.read_parquet(MAESTRO_PATH)
    df_maestro["ruta_desviacion_ritmo_U"] = (df_maestro["ruta_ritmo_km_semanal_frente_a_mes"] - 1.0).abs()
    df_maestro["taxeo_aprovechamiento_feriados_28d"] = df_maestro["taxeo_aprovechamiento_feriados_28d"].fillna(1.0)
    df_maestro["ruta_macrozona_dominante_28d"] = (
        df_maestro["ruta_macrozona_dominante_28d"].fillna("Desconocida").astype(str)
    )

    df_hist = _enriquecer_microdinamica(df_maestro, gps, micro, pagos)
    df_hist["impaga_al_momento_prev"] = _agregar_impaga_previa(df_hist, pagos)
    df_hist = df_hist[df_hist["target_observable"]].copy()

    # Unir dias_atraso real desde pagos_historia para los nuevos targets
    pagos_all = pd.concat([pagos, ev], ignore_index=True)
    pagos_all["num_cuota"] = pagos_all["num_cuota"].astype(int)
    df_hist["num_cuota"] = df_hist["num_cuota"].astype(int)
    df_hist = df_hist.merge(
        pagos_all[["codigo_cliente", "num_cuota", "dias_atraso"]].drop_duplicates(["codigo_cliente", "num_cuota"]),
        on=["codigo_cliente", "num_cuota"],
        how="left",
    )

    df_ev = _construir_features_cuotas(tpl, ev, pagos, gps, micro)
    for col in df_hist.columns:
        if col not in df_ev.columns and col not in ("target_observable", "atraso_7d_o_mas", "dias_atraso"):
            df_ev[col] = np.nan

    cols_excluir = {
        "codigo_cliente",
        "codigo_unidad",
        "num_cuota",
        "fecha_esperada",
        "fecha_esperada_original",
        "semana_iso",
        "target_observable",
        "atraso_7d_o_mas",
        "dias_atraso",
        "ya_completada_al_corte",
    }
    cols_num = [c for c in df_hist.columns if c not in cols_excluir and pd.api.types.is_numeric_dtype(df_hist[c])]
    cols_cat = cols_num + ["ruta_macrozona_dominante_28d"]
    return df_hist, df_ev, cols_num, cols_cat


def _fit_predict_regresor(
    tr: pd.DataFrame, te: pd.DataFrame, y_tr: np.ndarray, cols_num: list[str], cols_cat: list[str]
) -> np.ndarray:
    m_cat = CatBoostRegressor(
        iterations=450,
        depth=5,
        learning_rate=0.035,
        l2_leaf_reg=6.0,
        loss_function="RMSE",
        cat_features=["ruta_macrozona_dominante_28d"],
        verbose=0,
        random_seed=RANDOM_SEED,
    ).fit(tr[cols_cat], y_tr)
    m_xgb = XGBRegressor(
        n_estimators=300,
        max_depth=4,
        learning_rate=0.03,
        subsample=0.85,
        colsample_bytree=0.8,
        reg_alpha=1.5,
        reg_lambda=6.0,
        random_state=RANDOM_SEED,
        n_jobs=-1,
    ).fit(tr[cols_num], y_tr)
    pred = 0.55 * m_cat.predict(te[cols_cat]) + 0.45 * m_xgb.predict(te[cols_num])
    return np.clip(pred, 0.0, 30.0)


def _fit_predict_clasificador(
    tr: pd.DataFrame, te: pd.DataFrame, y_tr: np.ndarray, cols_num: list[str], cols_cat: list[str]
) -> np.ndarray:
    m_cat = CatBoostClassifier(
        iterations=450,
        depth=5,
        learning_rate=0.035,
        l2_leaf_reg=6.0,
        cat_features=["ruta_macrozona_dominante_28d"],
        verbose=0,
        random_seed=RANDOM_SEED,
    ).fit(tr[cols_cat], y_tr)
    m_xgb = XGBClassifier(
        n_estimators=300,
        max_depth=4,
        learning_rate=0.03,
        subsample=0.85,
        colsample_bytree=0.8,
        reg_alpha=1.5,
        reg_lambda=6.0,
        eval_metric="logloss",
        random_state=RANDOM_SEED,
        n_jobs=-1,
    ).fit(tr[cols_num], y_tr)
    p_cat = m_cat.predict_proba(te[cols_cat])[:, 1]
    p_xgb = m_xgb.predict_proba(te[cols_num])[:, 1]
    return 0.55 * p_cat + 0.45 * p_xgb


def main() -> None:
    df_hist, df_ev, cols_num, cols_cat = _preparar_datasets()

    # Targets derivados de dias_atraso
    df_hist["dias_atraso_clip"] = df_hist["dias_atraso"].fillna(0).clip(lower=0, upper=30).astype(float)
    df_hist["atraso_4d_o_mas"] = (df_hist["dias_atraso"].fillna(0) >= 4).astype(int)
    df_hist["autoregulariza_3d"] = (df_hist["dias_atraso"].fillna(0) <= 3).astype(int)

    tr = df_hist[df_hist["semana_iso"] <= 41].copy()
    va = df_hist[df_hist["semana_iso"].isin([42, 43])].copy()
    mask_va_sanos = (va["leasing_tasa_incumplimiento_previo"].fillna(0) == 0).to_numpy()
    mask_tr_sanos = (tr["leasing_tasa_incumplimiento_previo"].fillna(0) == 0).to_numpy()

    # 1) Evaluación fuera de tiempo (sem 42-43) - Regresor días de atraso
    pred_dias_va = _fit_predict_regresor(tr, va, tr["dias_atraso_clip"].to_numpy(), cols_num, cols_cat)
    y_dias_va = va["dias_atraso_clip"].to_numpy()
    y_7d_va = va["atraso_7d_o_mas"].to_numpy(int)

    # 2) Evaluación fuera de tiempo - Clasificador quiebre >=4d
    pred_4d_va = _fit_predict_clasificador(tr, va, tr["atraso_4d_o_mas"].to_numpy(), cols_num, cols_cat)
    y_4d_va = va["atraso_4d_o_mas"].to_numpy(int)

    # 3) Evaluación fuera de tiempo - Predictor de auto-regularización <=3d (en clientes sanos)
    tr_sanos = tr[mask_tr_sanos]
    va_sanos = va[mask_va_sanos]
    pred_auto_va = _fit_predict_clasificador(
        tr_sanos, va_sanos, tr_sanos["autoregulariza_3d"].to_numpy(), cols_num, cols_cat
    )
    y_auto_va = va_sanos["autoregulariza_3d"].to_numpy(int)

    metrics = {
        "validacion_out_of_time": "semanas 42-43 (entrenado <=41)",
        "n_val_total": int(len(va)),
        "n_val_sanos": int(mask_va_sanos.sum()),
        "modelo_A_regresor_dias_atraso": {
            "mae_total_dias": round(float(mean_absolute_error(y_dias_va, pred_dias_va)), 3),
            "rmse_total_dias": round(float(np.sqrt(mean_squared_error(y_dias_va, pred_dias_va))), 3),
            "spearman_total": round(float(spearmanr(y_dias_va, pred_dias_va).statistic), 4),
            "mae_sanos_dias": round(float(mean_absolute_error(y_dias_va[mask_va_sanos], pred_dias_va[mask_va_sanos])), 3),
            "spearman_sanos": round(float(spearmanr(y_dias_va[mask_va_sanos], pred_dias_va[mask_va_sanos]).statistic), 4),
            "recall_top20_mora7d_sanos": round(_recall_top_k(y_7d_va[mask_va_sanos], pred_dias_va[mask_va_sanos]), 4),
        },
        "modelo_B_clasificador_quiebre_4d": {
            "auc_total": round(float(roc_auc_score(y_4d_va, pred_4d_va)), 4),
            "logloss_total": round(float(log_loss(y_4d_va, pred_4d_va)), 4),
            "auc_sanos": round(float(roc_auc_score(y_4d_va[mask_va_sanos], pred_4d_va[mask_va_sanos])), 4),
            "logloss_sanos": round(float(log_loss(y_4d_va[mask_va_sanos], pred_4d_va[mask_va_sanos])), 4),
            "recall_top20_quiebre4d_sanos": round(_recall_top_k(y_4d_va[mask_va_sanos], pred_4d_va[mask_va_sanos]), 4),
            "recall_top20_mora7d_sanos": round(_recall_top_k(y_7d_va[mask_va_sanos], pred_4d_va[mask_va_sanos]), 4),
        },
        "modelo_C_autoregularizacion_3d_sanos": {
            "auc_sanos": round(float(roc_auc_score(y_auto_va, pred_auto_va)), 4),
            "logloss_sanos": round(float(log_loss(y_auto_va, pred_auto_va)), 4),
            "precision_top20_autoregulariza": round(
                float(y_auto_va[np.argsort(-pred_auto_va)[: max(1, int(np.ceil(len(y_auto_va) * 0.20)))]].mean()), 4
            ),
        },
    }

    # Reentrenar con todas las semanas observables (37-43) para puntuar 2-15 noviembre (702 cuotas)
    df_hist_sanos = df_hist[df_hist["leasing_tasa_incumplimiento_previo"].fillna(0) == 0]
    pred_dias_nov = _fit_predict_regresor(df_hist, df_ev, df_hist["dias_atraso_clip"].to_numpy(), cols_num, cols_cat)
    pred_4d_nov = _fit_predict_clasificador(df_hist, df_ev, df_hist["atraso_4d_o_mas"].to_numpy(), cols_num, cols_cat)
    pred_auto_nov = _fit_predict_clasificador(
        df_hist_sanos, df_ev, df_hist_sanos["autoregulariza_3d"].to_numpy(), cols_num, cols_cat
    )

    base_pred = pd.read_csv(DATA_PROCESSED / "predicciones_cuota.csv")
    out = base_pred.copy()
    out["dias_atraso_esperados"] = np.round(pred_dias_nov, 2)
    out["prob_quiebre_4d"] = np.round(pred_4d_nov, 4)
    out["prob_autoregularizacion_3d"] = np.round(pred_auto_nov, 4)

    # Respetar cuotas ya prepagadas antes del corte (probabilidad == 0.0)
    prepagadas = out["probabilidad"] == 0.0
    out.loc[prepagadas, "dias_atraso_esperados"] = 0.0
    out.loc[prepagadas, "prob_quiebre_4d"] = 0.0
    out.loc[prepagadas, "prob_autoregularizacion_3d"] = 1.0

    # Etiqueta operativa recomendada para el MVP
    top20_thresh = float(out["probabilidad"].quantile(0.80))
    acciones = []
    for r in out.itertuples(index=False):
        if r.probabilidad == 0.0:
            acciones.append("Prepagada al corte")
        elif r.probabilidad >= top20_thresh:
            acciones.append("Alerta prioritaria: fraccionamiento temprano / llamada")
        elif r.prob_quiebre_4d >= 0.35 or r.dias_atraso_esperados >= 3.5:
            acciones.append("Preventiva: recordatorio día 4 / seguimiento")
        elif r.prob_autoregularizacion_3d >= 0.85:
            acciones.append("Auto-regularización: sin llamada")
        else:
            acciones.append("Monitoreo pasivo GPS")
    out["accion_recomendada"] = acciones

    out.to_csv(OUT_CSV, index=False)
    metrics["distribucion_acciones_2_15_nov"] = out["accion_recomendada"].value_counts().to_dict()
    OUT_METRICS.write_text(json.dumps(metrics, indent=2, ensure_ascii=False), encoding="utf-8")
    print(json.dumps(metrics, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
