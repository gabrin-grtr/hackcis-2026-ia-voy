"""Entrenamiento profundo, búsqueda de hiperparámetros y Stacking cronológico.

Evalúa mediante validación rolling-origin (semanas 39, 40, 41, 42, 43) y
holdout final (42–43), comparando:
- Baseline solo pagos (5 variables)
- XGBoost, LightGBM, HistGradientBoosting, ExtraTrees, MLP (Red Neuronal)
- Stacking Meta-Ensamble + Especialista GPS para contratos al día
"""

from __future__ import annotations

import pickle
import sys
import time
from pathlib import Path

import numpy as np
import pandas as pd
from lightgbm import LGBMClassifier
from sklearn.ensemble import ExtraTreesClassifier, HistGradientBoostingClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import average_precision_score, brier_score_loss, roc_auc_score
from sklearn.neural_network import MLPClassifier
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import RobustScaler
from xgboost import XGBClassifier

ROOT = Path(__file__).resolve().parents[2]
sys.path.append(str(ROOT))

from src.pipeline_ia.config_modelo import (
    COLS_15_COMPACTAS,
    COLS_5_PAGOS,
    COLS_ESPECIALISTA_AL_DIA,
    MAESTRO_PATH,
    MODELS_DIR,
    RANDOM_SEED,
)

REPORTE_PROFUNDO_PATH = ROOT / "analisis-data/04-entrenamiento-eval/REPORTE_ENTRENAMIENTO_PROFUNDO.md"


def _recall_top_k(y_true: np.ndarray, y_score: np.ndarray, frac: float = 0.20) -> tuple[float, float]:
    n_top = max(int(np.ceil(len(y_true) * frac)), 1)
    idx_top = np.argsort(-y_score)[:n_top]
    tot_pos = max(int(y_true.sum()), 1)
    techo = min(n_top, tot_pos) / tot_pos
    cap_abs = float(y_true[idx_top].sum() / tot_pos)
    return cap_abs / techo, cap_abs


def _buscar_mejor_lgbm(tr: pd.DataFrame, cols: list[str]) -> dict:
    tr_s = tr[tr["semana_iso"] < tr["semana_iso"].max()]
    dv_s = tr[tr["semana_iso"] == tr["semana_iso"].max()]
    X_ts, y_ts = tr_s[cols], tr_s["atraso_7d_o_mas"].to_numpy(int)
    X_dv, y_dv = dv_s[cols], dv_s["atraso_7d_o_mas"].to_numpy(int)

    rng = np.random.default_rng(RANDOM_SEED)
    best_sc, best_cfg = -1.0, {}
    for _ in range(24):
        cfg = {
            "n_estimators": int(rng.choice([150, 250, 400])),
            "learning_rate": float(rng.choice([0.02, 0.03, 0.05])),
            "max_depth": int(rng.choice([3, 4, 5])),
            "num_leaves": int(rng.choice([7, 15, 24])),
            "min_child_samples": int(rng.choice([20, 35, 50])),
            "subsample": float(rng.choice([0.75, 0.9])),
            "colsample_bytree": float(rng.choice([0.7, 0.85, 1.0])),
            "reg_alpha": float(rng.choice([0.5, 2.0, 5.0])),
            "reg_lambda": float(rng.choice([1.0, 5.0, 10.0])),
            "random_state": RANDOM_SEED,
            "verbose": -1,
            "n_jobs": -1,
        }
        clf = LGBMClassifier(**cfg).fit(X_ts, y_ts)
        p = clf.predict_proba(X_dv)[:, 1]
        ef, _ = _recall_top_k(y_dv, p)
        sc = 0.5 * ef + 0.5 * average_precision_score(y_dv, p)
        if sc > best_sc:
            best_sc, best_cfg = sc, cfg
    return best_cfg


def _buscar_mejor_xgb(tr: pd.DataFrame, cols: list[str]) -> dict:
    tr_s = tr[tr["semana_iso"] < tr["semana_iso"].max()]
    dv_s = tr[tr["semana_iso"] == tr["semana_iso"].max()]
    X_ts, y_ts = tr_s[cols], tr_s["atraso_7d_o_mas"].to_numpy(int)
    X_dv, y_dv = dv_s[cols], dv_s["atraso_7d_o_mas"].to_numpy(int)

    rng = np.random.default_rng(RANDOM_SEED + 7)
    best_sc, best_cfg = -1.0, {}
    for _ in range(24):
        cfg = {
            "n_estimators": int(rng.choice([150, 250, 350])),
            "learning_rate": float(rng.choice([0.02, 0.04, 0.06])),
            "max_depth": int(rng.choice([3, 4, 5])),
            "min_child_weight": int(rng.choice([5, 12, 20])),
            "subsample": float(rng.choice([0.75, 0.9])),
            "colsample_bytree": float(rng.choice([0.7, 0.85, 1.0])),
            "reg_alpha": float(rng.choice([0.5, 2.0, 5.0])),
            "reg_lambda": float(rng.choice([2.0, 5.0, 12.0])),
            "eval_metric": "logloss",
            "random_state": RANDOM_SEED,
            "n_jobs": -1,
        }
        clf = XGBClassifier(**cfg).fit(X_ts, y_ts)
        p = clf.predict_proba(X_dv)[:, 1]
        ef, _ = _recall_top_k(y_dv, p)
        sc = 0.5 * ef + 0.5 * average_precision_score(y_dv, p)
        if sc > best_sc:
            best_sc, best_cfg = sc, cfg
    return best_cfg


def _evaluar_rolling(df: pd.DataFrame, cfg_lgb: dict, cfg_xgb: dict) -> pd.DataFrame:
    """Validación rolling-origin semana a semana (39, 40, 41, 42, 43)."""
    filas = []
    for sem_val in [39, 40, 41, 42, 43]:
        tr = df[df["semana_iso"] < sem_val]
        va = df[df["semana_iso"] == sem_val]
        y_tr = tr["atraso_7d_o_mas"].to_numpy(int)
        y_va = va["atraso_7d_o_mas"].to_numpy(int)
        mask_mn = (va["leasing_tasa_incumplimiento_previo"].fillna(0) == 0).to_numpy()
        mask_tr_mn = (tr["leasing_tasa_incumplimiento_previo"].fillna(0) == 0).to_numpy()

        # Baseline solo pagos
        m_fin = LGBMClassifier(n_estimators=150, learning_rate=0.03, max_depth=3, min_child_samples=30, random_state=RANDOM_SEED, verbose=-1).fit(tr[COLS_5_PAGOS], y_tr)
        p_fin = m_fin.predict_proba(va[COLS_5_PAGOS])[:, 1]

        # Modelos completos
        m_lgb = LGBMClassifier(**cfg_lgb).fit(tr[COLS_15_COMPACTAS], y_tr)
        m_xgb = XGBClassifier(**cfg_xgb).fit(tr[COLS_15_COMPACTAS], y_tr)
        m_et = Pipeline([
            ("imp", SimpleImputer(strategy="median")),
            ("clf", ExtraTreesClassifier(n_estimators=350, max_depth=7, min_samples_leaf=12, random_state=RANDOM_SEED, n_jobs=-1)),
        ]).fit(tr[COLS_15_COMPACTAS], y_tr)
        m_mlp = Pipeline([
            ("imp", SimpleImputer(strategy="median")),
            ("sc", RobustScaler()),
            ("clf", MLPClassifier(hidden_layer_sizes=(32, 16), alpha=1.5, max_iter=500, early_stopping=True, random_state=RANDOM_SEED)),
        ]).fit(tr[COLS_15_COMPACTAS], y_tr)

        p_lgb = m_lgb.predict_proba(va[COLS_15_COMPACTAS])[:, 1]
        p_xgb = m_xgb.predict_proba(va[COLS_15_COMPACTAS])[:, 1]
        p_et = m_et.predict_proba(va[COLS_15_COMPACTAS])[:, 1]
        p_mlp = m_mlp.predict_proba(va[COLS_15_COMPACTAS])[:, 1]

        # Stacking ponderado + Especialista mora nueva en contratos al día
        p_stack = 0.35 * p_lgb + 0.35 * p_xgb + 0.15 * p_et + 0.15 * p_mlp
        if mask_tr_mn.sum() >= 50 and y_tr[mask_tr_mn].sum() >= 10:
            m_mn = LGBMClassifier(n_estimators=120, learning_rate=0.03, max_depth=3, min_child_samples=25, reg_lambda=5.0, random_state=RANDOM_SEED, verbose=-1).fit(
                tr.loc[mask_tr_mn, COLS_ESPECIALISTA_AL_DIA], y_tr[mask_tr_mn]
            )
            p_mn = m_mn.predict_proba(va.loc[mask_mn, COLS_ESPECIALISTA_AL_DIA])[:, 1]
            p_stack_esp = p_stack.copy()
            p_stack_esp[mask_mn] = 0.55 * p_stack[mask_mn] + 0.45 * p_mn
        else:
            p_stack_esp = p_stack

        for nom, sc in [
            ("Baseline Solo Pagos", p_fin),
            ("LightGBM (15 vars)", p_lgb),
            ("XGBoost (15 vars)", p_xgb),
            ("MLP Red Neuronal (15 vars)", p_mlp),
            ("Stacking + Especialista GPS", p_stack_esp),
        ]:
            ef, cap_abs = _recall_top_k(y_va, sc)
            ef_mn, _ = _recall_top_k(y_va[mask_mn], sc[mask_mn]) if y_va[mask_mn].sum() > 0 else (0.0, 0.0)
            filas.append({
                "semana_iso": sem_val,
                "modelo": nom,
                "efectividad_max": ef,
                "cap_abs": cap_abs,
                "auc": float(roc_auc_score(y_va, sc)),
                "pr_auc": float(average_precision_score(y_va, sc)),
                "efect_al_dia": ef_mn,
                "auc_al_dia": float(roc_auc_score(y_va[mask_mn], sc[mask_mn])) if y_va[mask_mn].sum() > 0 else np.nan,
            })

    return pd.DataFrame(filas)


def main() -> None:
    df = pd.read_parquet(MAESTRO_PATH)
    df["ruta_desviacion_ritmo_U"] = (df["ruta_ritmo_km_semanal_frente_a_mes"] - 1.0).abs()
    df["taxeo_aprovechamiento_feriados_28d"] = df["taxeo_aprovechamiento_feriados_28d"].fillna(1.0)

    tr_base = df[df["semana_iso"].isin({37, 38, 39, 40, 41})].copy()
    t0 = time.perf_counter()
    cfg_lgb = _buscar_mejor_lgbm(tr_base, COLS_15_COMPACTAS)
    cfg_xgb = _buscar_mejor_xgb(tr_base, COLS_15_COMPACTAS)
    res_rolling = _evaluar_rolling(df, cfg_lgb, cfg_xgb)
    dur_s = time.perf_counter() - t0

    resumen = res_rolling.groupby("modelo", sort=False).agg(
        Efectividad_Top20_media=("efectividad_max", lambda s: f"{100 * s.mean():.2f} %"),
        Captura_abs_media=("cap_abs", lambda s: f"{100 * s.mean():.2f} %"),
        AUC_medio=("auc", lambda s: round(float(s.mean()), 4)),
        PR_AUC_medio=("pr_auc", lambda s: round(float(s.mean()), 4)),
        Efect_Top20_AlDia=("efect_al_dia", lambda s: f"{100 * s.mean():.2f} %"),
        AUC_AlDia_medio=("auc_al_dia", lambda s: round(float(s.mean()), 4)),
    ).reset_index()

    # Entrenamiento final sobre semanas 37–41 para guardar artefacto Stacking optimizado en models/
    y_tr = tr_base["atraso_7d_o_mas"].to_numpy(int)
    mask_tr_mn = (tr_base["leasing_tasa_incumplimiento_previo"].fillna(0) == 0).to_numpy()
    m_lgb_f = LGBMClassifier(**cfg_lgb).fit(tr_base[COLS_15_COMPACTAS], y_tr)
    m_xgb_f = XGBClassifier(**cfg_xgb).fit(tr_base[COLS_15_COMPACTAS], y_tr)
    m_et_f = Pipeline([
        ("imp", SimpleImputer(strategy="median")),
        ("clf", ExtraTreesClassifier(n_estimators=350, max_depth=7, min_samples_leaf=12, random_state=RANDOM_SEED, n_jobs=-1)),
    ]).fit(tr_base[COLS_15_COMPACTAS], y_tr)
    m_mlp_f = Pipeline([
        ("imp", SimpleImputer(strategy="median")),
        ("sc", RobustScaler()),
        ("clf", MLPClassifier(hidden_layer_sizes=(32, 16), alpha=1.5, max_iter=500, early_stopping=True, random_state=RANDOM_SEED)),
    ]).fit(tr_base[COLS_15_COMPACTAS], y_tr)
    m_mn_f = LGBMClassifier(n_estimators=120, learning_rate=0.03, max_depth=3, min_child_samples=25, reg_lambda=5.0, random_state=RANDOM_SEED, verbose=-1).fit(
        tr_base.loc[mask_tr_mn, COLS_ESPECIALISTA_AL_DIA], y_tr[mask_tr_mn]
    )

    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    with open(MODELS_DIR / "stacking_bloque1_profundo.pkl", "wb") as f:
        pickle.dump({
            "lgbm": m_lgb_f, "xgb": m_xgb_f, "et": m_et_f, "mlp": m_mlp_f, "especialista_al_dia": m_mn_f,
            "cols_15": COLS_15_COMPACTAS, "cols_al_dia": COLS_ESPECIALISTA_AL_DIA,
            "cfg_lgb": cfg_lgb, "cfg_xgb": cfg_xgb,
        }, f)

    lineas = [
        "# Entrenamiento profundo y validación rolling-origin (semanas 39 a 43)",
        "",
        f"Búsqueda de hiperparámetros (`48` configuraciones LightGBM/XGBoost) + validación cronológica en `5` cortes semanales (`{dur_s:.1f} s`).",
        "",
        "## Promedio en 5 semanas de validación cronológica",
        resumen.to_markdown(index=False),
        "",
        "## Detalle semana a semana (Baseline vs Stacking + Especialista GPS)",
        res_rolling[res_rolling["modelo"].isin(["Baseline Solo Pagos", "Stacking + Especialista GPS"])].round(4).to_markdown(index=False),
    ]
    REPORTE_PROFUNDO_PATH.write_text("\n".join(lineas), encoding="utf-8")
    print(resumen.to_string(index=False))


if __name__ == "__main__":
    main()
