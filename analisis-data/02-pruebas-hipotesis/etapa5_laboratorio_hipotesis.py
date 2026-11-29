"""Etapa 5: Laboratorio de hipótesis no lineales, interacciones y criterios de descarte.

Incluye:
- Mutual Information (dependencia no lineal general)
- Distance Correlation (dCor)
- Weight of Evidence (WoE) e Information Value (IV) por deciles
- Pruebas no paramétricas Mann-Whitney U y Kolmogorov-Smirnov (KS)
- Corrección Benjamini-Hochberg (FDR) por múltiples comparaciones
- Árbol superficial de reglas explícitas (profundidad 3)
- Segmentación no supervisada (Gaussian Mixture) sobre señales clave
"""

from __future__ import annotations

import numpy as np
import pandas as pd
from scipy.spatial.distance import pdist, squareform
from scipy.stats import ks_2samp, mannwhitneyu
from sklearn.feature_selection import mutual_info_classif
from sklearn.impute import SimpleImputer
from sklearn.mixture import GaussianMixture
from sklearn.preprocessing import RobustScaler
from sklearn.tree import DecisionTreeClassifier, export_text

import sys
from pathlib import Path
sys.path.append(str(Path(__file__).resolve().parent.parent / "01-eda-correlaciones"))
from config_eda import (
    ALPHA_FDR,
    MIN_DCOR_ACEPTABLE,
    MIN_IV_ACEPTABLE,
    MIN_KS_ACEPTABLE,
    MIN_MI_ACEPTABLE,
    MIN_MUESTRA_VALIDA,
    RANDOM_SEED,
)


def _distance_correlation(x: np.ndarray, y: np.ndarray) -> float:
    """Calcula distance correlation (dCor) sobre una muestra acotada para eficiencia."""
    if len(x) > 1500:
        rng = np.random.default_rng(RANDOM_SEED)
        idx = rng.choice(len(x), size=1500, replace=False)
        x, y = x[idx], y[idx]

    a = squareform(pdist(x[:, None], metric="euclidean"))
    b = squareform(pdist(y[:, None], metric="euclidean"))
    A = a - a.mean(axis=0, keepdims=True) - a.mean(axis=1, keepdims=True) + a.mean()
    B = b - b.mean(axis=0, keepdims=True) - b.mean(axis=1, keepdims=True) + b.mean()

    dcov2_xy = float((A * B).mean())
    dcov2_xx = float((A * A).mean())
    dcov2_yy = float((B * B).mean())
    denom = np.sqrt(max(dcov2_xx, 0.0) * max(dcov2_yy, 0.0))
    if denom <= 1e-12:
        return 0.0
    return float(np.sqrt(max(dcov2_xy, 0.0) / denom))


def _calcular_iv_deciles(x: pd.Series, y: pd.Series, bins: int = 10) -> tuple[float, pd.DataFrame]:
    """Calcula Information Value (IV) y tasa de atraso por cuantiles."""
    df_tmp = pd.DataFrame({"x": x, "y": y}).dropna()
    if len(df_tmp) < 50 or df_tmp["x"].nunique() < 3:
        return 0.0, pd.DataFrame()

    df_tmp["bin"] = pd.qcut(df_tmp["x"], q=min(bins, df_tmp["x"].nunique()), duplicates="drop")
    tot_pos = max(int((df_tmp["y"] == 1).sum()), 1)
    tot_neg = max(int((df_tmp["y"] == 0).sum()), 1)

    agg = df_tmp.groupby("bin", observed=True).agg(
        total=("y", "count"),
        positivos=("y", "sum"),
    )
    agg["negativos"] = agg["total"] - agg["positivos"]
    agg["dist_pos"] = (agg["positivos"] + 0.5) / (tot_pos + 0.5)
    agg["dist_neg"] = (agg["negativos"] + 0.5) / (tot_neg + 0.5)
    agg["woe"] = np.log(agg["dist_pos"] / agg["dist_neg"])
    agg["iv_bin"] = (agg["dist_pos"] - agg["dist_neg"]) * agg["woe"]
    agg["tasa_atraso_pct"] = (100.0 * agg["positivos"] / agg["total"]).round(2)

    return float(agg["iv_bin"].sum()), agg.reset_index()


def _ajuste_fdr_bh(pvalues: np.ndarray) -> np.ndarray:
    """Corrección Benjamini-Hochberg para múltiples pruebas."""
    m = len(pvalues)
    if m == 0:
        return pvalues
    order = np.argsort(pvalues)
    ranked = pvalues[order]
    adj = np.minimum.accumulate((ranked * m / np.arange(1, m + 1))[::-1])[::-1]
    adj = np.clip(adj, 0.0, 1.0)
    out = np.empty_like(adj)
    out[order] = adj
    return out


def ejecutar_laboratorio_pruebas(df: pd.DataFrame, cols: list[str]) -> dict:
    """Evalúa cada señal bajo pruebas no lineales y aplica criterios de aceptación."""
    resultados = []
    tablas_iv = {}

    for col in cols:
        sub = df[[col, "atraso_7d_o_mas"]].dropna()
        n_val = len(sub)
        if n_val < MIN_MUESTRA_VALIDA or sub[col].nunique() < 3:
            resultados.append(
                {
                    "variable": col,
                    "n_valido": n_val,
                    "iv": 0.0,
                    "ks": 0.0,
                    "mutual_info": 0.0,
                    "dcor": 0.0,
                    "p_mw": 1.0,
                    "estado": "DESCARTADA",
                    "motivo": f"Muestra o variabilidad insuficiente (n={n_val})",
                }
            )
            continue

        x = sub[col].to_numpy(dtype=float)
        y = sub["atraso_7d_o_mas"].to_numpy(dtype=int)
        x1, x0 = x[y == 1], x[y == 0]
        if len(x1) < 20 or len(x0) < 20:
            continue

        _, p_mw = mannwhitneyu(x1, x0, alternative="two-sided")
        ks_stat, _ = ks_2samp(x1, x0)
        mi = float(mutual_info_classif(x[:, None], y, random_state=RANDOM_SEED)[0])
        dcor = _distance_correlation(x, y.astype(float))
        iv, tabla_iv = _calcular_iv_deciles(sub[col], sub["atraso_7d_o_mas"])
        if not tabla_iv.empty:
            tablas_iv[col] = tabla_iv

        resultados.append(
            {
                "variable": col,
                "n_valido": int(n_val),
                "iv": round(iv, 4),
                "ks": round(float(ks_stat), 4),
                "mutual_info": round(mi, 4),
                "dcor": round(dcor, 4),
                "p_mw": float(p_mw),
                "estado": "PENDIENTE",
                "motivo": "",
            }
        )

    res_df = pd.DataFrame(resultados)
    mask_eval = res_df["estado"] == "PENDIENTE"
    if mask_eval.any():
        res_df.loc[mask_eval, "p_adj_fdr"] = _ajuste_fdr_bh(res_df.loc[mask_eval, "p_mw"].to_numpy())
        for idx in res_df[mask_eval].index:
            row = res_df.loc[idx]
            p_ok = row["p_adj_fdr"] < ALPHA_FDR
            efecto_ok = (
                (row["iv"] >= MIN_IV_ACEPTABLE)
                or (row["ks"] >= MIN_KS_ACEPTABLE)
                or (row["mutual_info"] >= MIN_MI_ACEPTABLE)
                or (row["dcor"] >= MIN_DCOR_ACEPTABLE)
            )
            if p_ok and efecto_ok:
                res_df.loc[idx, "estado"] = "ACEPTADA"
                res_df.loc[idx, "motivo"] = "Supera umbral FDR y tamaño de efecto"
            else:
                res_df.loc[idx, "estado"] = "DESCARTADA"
                res_df.loc[idx, "motivo"] = (
                    "Sin significancia FDR" if not p_ok else "Tamaño de efecto bajo (IV/KS/MI/dCor)"
                )
    else:
        res_df["p_adj_fdr"] = 1.0

    res_df = res_df.sort_values(["estado", "iv", "dcor"], ascending=[True, False, False])

    # Árbol superficial para extraer reglas explícitas de interacción
    aceptadas = res_df.loc[res_df["estado"] == "ACEPTADA", "variable"].head(8).tolist()
    reglas_texto = "Sin suficientes variables aceptadas para árbol de reglas."
    if len(aceptadas) >= 2:
        X_tree = SimpleImputer(strategy="median").fit_transform(df[aceptadas])
        clf = DecisionTreeClassifier(
            max_depth=3,
            min_samples_leaf=40,
            class_weight="balanced",
            random_state=RANDOM_SEED,
        )
        clf.fit(X_tree, df["atraso_7d_o_mas"])
        reglas_texto = export_text(clf, feature_names=aceptadas)

    # Micro-segmentación GMM sobre las top variables aceptadas
    clusters_df = pd.DataFrame()
    if len(aceptadas) >= 3:
        top_c = aceptadas[:5]
        X_gmm = RobustScaler().fit_transform(SimpleImputer(strategy="median").fit_transform(df[top_c]))
        gmm = GaussianMixture(n_components=4, random_state=RANDOM_SEED)
        labels = gmm.fit_predict(X_gmm)
        tmp = df[top_c + ["atraso_7d_o_mas"]].copy()
        tmp["cluster_gmm"] = labels
        clusters_df = tmp.groupby("cluster_gmm").agg(
            contratos_cuotas=("atraso_7d_o_mas", "count"),
            tasa_atraso_pct=("atraso_7d_o_mas", lambda s: round(100.0 * s.mean(), 2)),
            **{f"{c}_mediana": (c, "median") for c in top_c[:3]},
        ).reset_index()

    return {
        "tabla_pruebas": res_df,
        "tablas_iv": tablas_iv,
        "reglas_arbol": reglas_texto,
        "clusters_gmm": clusters_df,
    }
