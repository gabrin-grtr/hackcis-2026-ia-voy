"""Ajuste fino de modelos especializados, modelo de referencia solo pagos y análisis Pareto."""

from __future__ import annotations

import pickle
import sys
import time
from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from scipy.stats import spearmanr
from sklearn.calibration import CalibratedClassifierCV
from sklearn.ensemble import (
    ExtraTreesClassifier,
    HistGradientBoostingClassifier,
    HistGradientBoostingRegressor,
)
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    average_precision_score,
    brier_score_loss,
    mean_absolute_error,
    root_mean_squared_error,
    roc_auc_score,
)
from sklearn.mixture import GaussianMixture
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import RobustScaler, SplineTransformer

ROOT = Path(__file__).resolve().parents[2]
sys.path.append(str(ROOT))

from src.pipeline_ia.config_modelo import (
    COLS_15_COMPACTAS,
    COLS_5_PAGOS,
    COLS_ESPECIALISTA_AL_DIA,
    MAESTRO_PATH,
    MODELS_DIR,
    PAGOS_HIST_PATH,
    RANDOM_SEED,
    RAW_1B_PATH,
    SEMANAS_TRAIN,
    SEMANAS_VAL,
)

REPORTE_PATH = ROOT / "analisis-data/04-entrenamiento-eval/REPORTE_FINAL_MODELOS_Y_PARETO.md"
GRAF_PARETO_PATH = ROOT / "analisis-data/04-entrenamiento-eval/pareto_eficiencia_vs_precision.png"


def _metricas_clasificacion(y_true: np.ndarray, probs: np.ndarray, mask_mn: np.ndarray) -> dict:
    n_top = max(int(np.ceil(len(y_true) * 0.20)), 1)
    idx_top = np.argsort(-probs)[:n_top]
    tot_pos = max(int(y_true.sum()), 1)
    techo = min(n_top, tot_pos) / tot_pos
    cap_abs = float(y_true[idx_top].sum() / tot_pos)
    efect = cap_abs / techo

    ym, pm = y_true[mask_mn], probs[mask_mn]
    n_top_m = max(int(np.ceil(len(ym) * 0.20)), 1)
    cap_mn = float(ym[np.argsort(-pm)[:n_top_m]].sum() / max(int(ym.sum()), 1))

    return {
        "efect_techo": efect,
        "cap_abs": cap_abs,
        "auc": float(roc_auc_score(y_true, probs)),
        "pr_auc": float(average_precision_score(y_true, probs)),
        "brier": float(brier_score_loss(y_true, probs)),
        "cap_mn": cap_mn,
        "auc_mn": float(roc_auc_score(ym, pm)),
    }


def _ajustar_hgb_fino(tr: pd.DataFrame, cols: list[str], y_col: str = "atraso_7d_o_mas") -> dict:
    """Búsqueda fina cronológica (train 37-40 -> dev 41) para elegir mejores hiperparámetros."""
    tr_sub = tr[tr["semana_iso"] <= 40]
    dev_sub = tr[tr["semana_iso"] == 41]
    X_ts, y_ts = tr_sub[cols], tr_sub[y_col].to_numpy(int)
    X_dv, y_dv = dev_sub[cols], dev_sub[y_col].to_numpy(int)

    mejor_score = -1.0
    mejor_cfg = {"max_iter": 120, "learning_rate": 0.04, "max_depth": 4, "min_samples_leaf": 30, "l2_regularization": 2.0}
    for max_depth in (3, 4):
        for lr in (0.03, 0.05):
            for min_leaf in (25, 40):
                for l2 in (1.5, 4.0):
                    clf = HistGradientBoostingClassifier(
                        max_iter=150,
                        learning_rate=lr,
                        max_depth=max_depth,
                        min_samples_leaf=min_leaf,
                        l2_regularization=l2,
                        random_state=RANDOM_SEED,
                    )
                    clf.fit(X_ts, y_ts)
                    p_dv = clf.predict_proba(X_dv)[:, 1]
                    sc = 0.5 * roc_auc_score(y_dv, p_dv) + 0.5 * average_precision_score(y_dv, p_dv)
                    if sc > mejor_score:
                        mejor_score = sc
                        mejor_cfg = {
                            "max_iter": 150,
                            "learning_rate": lr,
                            "max_depth": max_depth,
                            "min_samples_leaf": min_leaf,
                            "l2_regularization": l2,
                        }
    return mejor_cfg


def main() -> None:
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    df = pd.read_parquet(MAESTRO_PATH)
    pagos = pd.read_parquet(PAGOS_HIST_PATH)
    df = df.merge(
        pagos[["codigo_cliente", "num_cuota", "dias_atraso_efectivo_corte"]],
        on=["codigo_cliente", "num_cuota"],
        how="left",
    )
    df["ruta_desviacion_ritmo_U"] = (df["ruta_ritmo_km_semanal_frente_a_mes"] - 1.0).abs()
    # Si no hubo feriados en la ventana previa, se asigna valor neutral 1.0 (ritmo normal)
    df["taxeo_aprovechamiento_feriados_28d"] = df["taxeo_aprovechamiento_feriados_28d"].fillna(1.0)

    tr = df[df["semana_iso"].isin(SEMANAS_TRAIN)].copy()
    val = df[df["semana_iso"].isin(SEMANAS_VAL)].copy()
    y_tr = tr["atraso_7d_o_mas"].to_numpy(int)
    y_val = val["atraso_7d_o_mas"].to_numpy(int)
    mask_tr_mn = (tr["leasing_tasa_incumplimiento_previo"].fillna(0) == 0).to_numpy()
    mask_val_mn = (val["leasing_tasa_incumplimiento_previo"].fillna(0) == 0).to_numpy()

    # 1. Ajuste fino y entrenamiento del Modelo de Referencia (Solo Historial de Pagos, 5 vars)
    cfg_fin = _ajustar_hgb_fino(tr, COLS_5_PAGOS)
    m_fin_hgb = HistGradientBoostingClassifier(**cfg_fin, random_state=RANDOM_SEED).fit(tr[COLS_5_PAGOS], y_tr)
    m_fin_lr = Pipeline([
        ("imp", SimpleImputer(strategy="median")),
        ("sc", RobustScaler()),
        ("sp", SplineTransformer(n_knots=4, degree=2)),
        ("clf", LogisticRegression(C=0.3, max_iter=1000, random_state=RANDOM_SEED)),
    ]).fit(tr[COLS_5_PAGOS], y_tr)
    p_fin = 0.5 * m_fin_hgb.predict_proba(val[COLS_5_PAGOS])[:, 1] + 0.5 * m_fin_lr.predict_proba(val[COLS_5_PAGOS])[:, 1]

    # 2. Ajuste fino del Modelo Global (15 vars compactas: HGB + Splines/Logística + ExtraTrees)
    cfg_15 = _ajustar_hgb_fino(tr, COLS_15_COMPACTAS)
    t0 = time.perf_counter()
    m_15_hgb = HistGradientBoostingClassifier(**cfg_15, random_state=RANDOM_SEED).fit(tr[COLS_15_COMPACTAS], y_tr)
    m_15_sp = Pipeline([
        ("imp", SimpleImputer(strategy="median")),
        ("sc", RobustScaler()),
        ("sp", SplineTransformer(n_knots=4, degree=2)),
        ("clf", LogisticRegression(C=0.25, max_iter=1500, random_state=RANDOM_SEED)),
    ]).fit(tr[COLS_15_COMPACTAS], y_tr)
    m_15_et = Pipeline([
        ("imp", SimpleImputer(strategy="median")),
        ("clf", ExtraTreesClassifier(n_estimators=300, max_depth=7, min_samples_leaf=15, random_state=RANDOM_SEED, n_jobs=-1)),
    ]).fit(tr[COLS_15_COMPACTAS], y_tr)
    t_train_15_ms = (time.perf_counter() - t0) * 1000.0

    t0 = time.perf_counter()
    p_15_hgb = m_15_hgb.predict_proba(val[COLS_15_COMPACTAS])[:, 1]
    p_15_sp = m_15_sp.predict_proba(val[COLS_15_COMPACTAS])[:, 1]
    p_15_et = m_15_et.predict_proba(val[COLS_15_COMPACTAS])[:, 1]
    p_15_ens = 0.45 * p_15_hgb + 0.35 * p_15_sp + 0.20 * p_15_et
    t_inf_15_ms = (time.perf_counter() - t0) * 1000.0

    # 3. Modelo Especialista Mora Nueva (contratos al día)
    cfg_mn = _ajustar_hgb_fino(tr[mask_tr_mn], COLS_ESPECIALISTA_AL_DIA)
    m_mn = HistGradientBoostingClassifier(**cfg_mn, random_state=RANDOM_SEED).fit(
        tr.loc[mask_tr_mn, COLS_ESPECIALISTA_AL_DIA], y_tr[mask_tr_mn]
    )
    p_mn_esp = m_mn.predict_proba(val.loc[mask_val_mn, COLS_ESPECIALISTA_AL_DIA])[:, 1]

    # 4. Modelo Regresor de Severidad (días esperados de atraso)
    y_dias_tr = tr["dias_atraso_efectivo_corte"].clip(lower=-5, upper=30).fillna(0).to_numpy(float)
    y_dias_val = val["dias_atraso_efectivo_corte"].clip(lower=-5, upper=30).fillna(0).to_numpy(float)
    reg_dias = HistGradientBoostingRegressor(
        max_iter=150, learning_rate=0.04, max_depth=4, min_samples_leaf=30, l2_regularization=2.0, random_state=RANDOM_SEED
    ).fit(tr[COLS_15_COMPACTAS], y_dias_tr)
    pred_dias_val = reg_dias.predict(val[COLS_15_COMPACTAS])
    mae_dias = float(mean_absolute_error(y_dias_val, pred_dias_val))
    rmse_dias = float(root_mean_squared_error(y_dias_val, pred_dias_val))
    rho_dias, _ = spearmanr(pred_dias_val, y_dias_val)

    # 5. Modelo de Perfiles Operativos (GMM 4 clusters sobre 15 variables)
    pipe_gmm = Pipeline([
        ("imp", SimpleImputer(strategy="median")),
        ("sc", RobustScaler()),
        ("gmm", GaussianMixture(n_components=4, random_state=RANDOM_SEED)),
    ]).fit(tr[COLS_15_COMPACTAS])
    clusters_val = pipe_gmm.predict(val[COLS_15_COMPACTAS])
    perfiles_df = pd.DataFrame({"perfil": clusters_val, "y": y_val, "dias": y_dias_val}).groupby("perfil").agg(
        cuotas=("y", "count"),
        tasa_atraso_pct=("y", lambda s: round(100.0 * s.mean(), 2)),
        dias_atraso_medio=("dias", lambda s: round(float(s.mean()), 2)),
    ).reset_index().sort_values("tasa_atraso_pct", ascending=False)

    # 6. Comparativa Pareto: Eficiencia vs Precisión (5 vs 15 vs 35 vs 68 variables)
    cols_35 = [
        c for c in df.columns
        if pd.api.types.is_numeric_dtype(df[c])
        and c not in ("num_cuota", "semana_iso", "target_observable", "atraso_7d_o_mas", "dias_atraso_efectivo_corte")
    ]
    df_1b = pd.read_parquet(RAW_1B_PATH)
    if "h5_aprov_feriados_eventos" in df_1b:
        df_1b["h5_aprov_feriados_eventos"] = df_1b["h5_aprov_feriados_eventos"].fillna(1.0)
    tr_1b = df_1b[df_1b["semana_iso"].isin(SEMANAS_TRAIN)].copy()
    val_1b = df_1b[df_1b["semana_iso"].isin(SEMANAS_VAL)].copy()
    cols_68 = [
        c for c in df_1b.columns
        if pd.api.types.is_numeric_dtype(df_1b[c])
        and c not in ("num_cuota", "semana_iso", "target_observable", "atraso_7d_o_mas")
    ]

    pareto_rows = []
    configs_pareto = [
        ("Solo pagos (5 vars)", tr[COLS_5_PAGOS], val[COLS_5_PAGOS], m_fin_hgb, p_fin),
        ("Compacto (15 vars)", tr[COLS_15_COMPACTAS], val[COLS_15_COMPACTAS], None, None),
        ("Maestro (36 vars)", tr[cols_35], val[cols_35], None, None),
        ("Bruto 1B (64 vars)", tr_1b[cols_68], val_1b[cols_68], None, None),
    ]

    for label, Xtr_p, Xval_p, _, _ in configs_pareto:
        t0 = time.perf_counter()
        m_p_hgb = HistGradientBoostingClassifier(**cfg_15, random_state=RANDOM_SEED).fit(Xtr_p, y_tr)
        m_p_sp = Pipeline([
            ("imp", SimpleImputer(strategy="median")),
            ("sc", RobustScaler()),
            ("clf", LogisticRegression(C=0.3, max_iter=1000, random_state=RANDOM_SEED)),
        ]).fit(Xtr_p, y_tr)
        t_tr_ms = (time.perf_counter() - t0) * 1000.0

        t0 = time.perf_counter()
        pr = 0.65 * m_p_hgb.predict_proba(Xval_p)[:, 1] + 0.35 * m_p_sp.predict_proba(Xval_p)[:, 1]
        t_inf_ms = (time.perf_counter() - t0) * 1000.0

        size_kb = len(pickle.dumps((m_p_hgb, m_p_sp))) / 1024.0
        met = _metricas_clasificacion(y_val, pr, mask_val_mn)
        pareto_rows.append({
            "Esquema": label,
            "Variables": Xtr_p.shape[1],
            "Train (ms)": round(t_tr_ms, 1),
            "Inferencia (ms)": round(t_inf_ms, 1),
            "Tamaño (KB)": round(size_kb, 1),
            "Efectividad máx. Top 20 %": f"{100 * met['efect_techo']:.2f} %",
            "AUC-ROC": round(met["auc"], 4),
            "PR-AUC": round(met["pr_auc"], 4),
            "Brier": round(met["brier"], 4),
            "AUC (Al día)": round(met["auc_mn"], 4),
        })

    pareto_df = pd.DataFrame(pareto_rows)

    # Gráfica Pareto Eficiencia vs Precisión
    fig, ax = plt.subplots(figsize=(8.2, 4.8))
    x_lat = pareto_df["Inferencia (ms)"].to_numpy()
    y_auc = pareto_df["AUC-ROC"].to_numpy()
    ax.scatter(x_lat, y_auc, s=[140, 220, 180, 160], c=["#7f7f7f", "#2ca02c", "#1f77b4", "#ff7f0e"], edgecolors="#222222", zorder=3)
    for r in pareto_df.itertuples():
        ax.annotate(f"{r.Esquema}\n(AUC={r._7:.4f}, {r._4:.1f} ms)", (r._4, r._7), textcoords="offset points", xytext=(8, -4), fontsize=8.5)
    ax.set_xlabel("Latencia de inferencia por lote de 994 cuotas (ms)")
    ax.set_ylabel("Poder discriminante (AUC-ROC)")
    ax.set_title("Equilibrio entre latencia operativa y precisión predictiva")
    ax.grid(True, alpha=0.4)
    fig.tight_layout()
    fig.savefig(GRAF_PARETO_PATH, dpi=150, bbox_inches="tight")
    plt.close(fig)

    # Guardar artefactos entrenados con pesos finos
    artefactos = {
        "modelo_referencia_pagos": {"hgb": m_fin_hgb, "lr": m_fin_lr, "cols": COLS_5_PAGOS},
        "modelo_global_15": {"hgb": m_15_hgb, "splines": m_15_sp, "et": m_15_et, "cols": COLS_15_COMPACTAS},
        "modelo_al_dia": {"hgb": m_mn, "cols": COLS_ESPECIALISTA_AL_DIA},
        "regresor_severidad": {"reg": reg_dias, "cols": COLS_15_COMPACTAS},
        "perfiles_gmm": {"pipe": pipe_gmm, "cols": COLS_15_COMPACTAS},
    }
    with open(MODELS_DIR / "modelos_bloque1_finos.pkl", "wb") as f:
        pickle.dump(artefactos, f)

    # Resumen de modelos principales
    met_fin = _metricas_clasificacion(y_val, p_fin, mask_val_mn)
    met_15 = _metricas_clasificacion(y_val, p_15_ens, mask_val_mn)
    met_mn_only = float(roc_auc_score(y_val[mask_val_mn], p_mn_esp))
    n_top_m = max(int(np.ceil(mask_val_mn.sum() * 0.20)), 1)
    cap_mn_only = float(y_val[mask_val_mn][np.argsort(-p_mn_esp)[:n_top_m]].sum() / max(int(y_val[mask_val_mn].sum()), 1))

    res_modelos = pd.DataFrame([
        {
            "Modelo": "Referencia Solo Pagos (5 vars)",
            "Efectividad máx. Top 20 %": f"{100 * met_fin['efect_techo']:.2f} %",
            "AUC-ROC": round(met_fin["auc"], 4),
            "PR-AUC": round(met_fin["pr_auc"], 4),
            "Brier": round(met_fin["brier"], 4),
            "Captura Al día (Top 20 %)": f"{100 * met_fin['cap_mn']:.2f} %",
        },
        {
            "Modelo": "Global IA Compacto (15 vars: HGB+Splines+ET)",
            "Efectividad máx. Top 20 %": f"{100 * met_15['efect_techo']:.2f} %",
            "AUC-ROC": round(met_15["auc"], 4),
            "PR-AUC": round(met_15["pr_auc"], 4),
            "Brier": round(met_15["brier"], 4),
            "Captura Al día (Top 20 %)": f"{100 * met_15['cap_mn']:.2f} %",
        },
        {
            "Modelo": "Especialista Mora Nueva (Solo Al día)",
            "Efectividad máx. Top 20 %": "Aplica a contratos al día",
            "AUC-ROC": round(met_mn_only, 4),
            "PR-AUC": "-",
            "Brier": "-",
            "Captura Al día (Top 20 %)": f"{100 * cap_mn_only:.2f} %",
        },
    ])

    lineas = [
        "# Entrenamiento fino de modelos y análisis Eficiencia vs Precisión",
        "",
        "## 1. Desempeño de modelos especializados frente a referencia solo pagos",
        res_modelos.to_markdown(index=False),
        "",
        "## 2. Regresor de severidad (`dias_atraso_esperados`)",
        f"- `MAE`: **`{mae_dias:.2f}` días** | `RMSE`: **`{rmse_dias:.2f}` días** | Correlación Spearman: **`{rho_dias:.4f}`**.",
        "",
        "## 3. Perfiles operativos identificados (GMM 4 clusters)",
        perfiles_df.to_markdown(index=False),
        "",
        "## 4. Frontera Pareto: eficiencia frente a precisión (5 vs 15 vs 36 vs 64 variables)",
        pareto_df.to_markdown(index=False),
        "",
        "![Equilibrio entre latencia operativa y precisión predictiva](pareto_eficiencia_vs_precision.png)",
    ]
    REPORTE_PATH.write_text("\n".join(lineas), encoding="utf-8")
    print("=== MODELOS ESPECIALIZADOS ===")
    print(res_modelos.to_string(index=False))
    print(f"\nRegresor severidad -> MAE: {mae_dias:.2f} d | RMSE: {rmse_dias:.2f} d | Spearman: {rho_dias:.4f}")
    print("\n=== PARETO EFICIENCIA VS PRECISION ===")
    print(pareto_df.to_string(index=False))


if __name__ == "__main__":
    main()
