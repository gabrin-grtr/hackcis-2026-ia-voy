"""Etapa 4: Estructura lineal, correlaciones combinatorias, VIF y diagnóstico PCA."""

from __future__ import annotations

import numpy as np
import pandas as pd
from scipy.stats import kendalltau, pearsonr, spearmanr
from sklearn.decomposition import PCA
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import PowerTransformer, RobustScaler

META_COLS = {
    "codigo_cliente",
    "codigo_unidad",
    "num_cuota",
    "fecha_esperada",
    "semana_iso",
    "target_observable",
    "atraso_7d_o_mas",
}


def seleccionar_columnas_numericas(df: pd.DataFrame, min_no_nulos_pct: float = 0.30) -> list[str]:
    """Filtra columnas numéricas con suficiente cobertura y varianza no nula."""
    cols = []
    for c in df.columns:
        if c in META_COLS or not pd.api.types.is_numeric_dtype(df[c]):
            continue
        if df[c].notna().mean() < min_no_nulos_pct:
            continue
        if df[c].nunique(dropna=True) <= 2:
            continue
        cols.append(c)
    return cols


def clasificar_variable(nombre: str) -> str:
    """Distingue variables base (crudas) de variables derivadas de 2do/3er orden."""
    if nombre.startswith(("ratio_", "delta_", "riesgo_cruzado_")) or "pendiente" in nombre or "cv" in nombre:
        return "Derivado"
    return "Crudo"


def calcular_correlaciones_target(df: pd.DataFrame, cols: list[str]) -> pd.DataFrame:
    """Calcula Pearson, Spearman y Kendall de cada feature contra atraso_7d_o_mas."""
    y = df["atraso_7d_o_mas"].to_numpy(dtype=float)
    filas = []

    for c in cols:
        sub = df[[c, "atraso_7d_o_mas"]].dropna()
        if len(sub) < 30:
            continue
        x = sub[c].to_numpy(dtype=float)
        yt = sub["atraso_7d_o_mas"].to_numpy(dtype=float)

        r_p, p_p = pearsonr(x, yt)
        r_s, p_s = spearmanr(x, yt)
        r_k, p_k = kendalltau(x, yt)

        filas.append(
            {
                "variable": c,
                "tipo": clasificar_variable(c),
                "n": int(len(sub)),
                "pearson_r": round(float(r_p), 4),
                "spearman_rho": round(float(r_s), 4),
                "kendall_tau": round(float(r_k), 4),
                "p_spearman": float(p_s),
                "p_pearson": float(p_p),
                "p_kendall": float(p_k),
            }
        )

    out = pd.DataFrame(filas)
    if not out.empty:
        out["abs_spearman"] = out["spearman_rho"].abs()
        out = out.sort_values("abs_spearman", ascending=False).drop(columns=["abs_spearman"])
    return out


def calcular_correlaciones_cruzadas(df: pd.DataFrame, cols: list[str], top_n: int = 25) -> pd.DataFrame:
    """Evalúa pares Crudo×Crudo, Derivado×Derivado y Crudo×Derivado."""
    corr_s = df[cols].corr(method="spearman")
    pares = []
    for i, c1 in enumerate(cols):
        for c2 in cols[i + 1 :]:
            val = corr_s.loc[c1, c2]
            if pd.isna(val):
                continue
            t1, t2 = clasificar_variable(c1), clasificar_variable(c2)
            cruce = "Crudo x Crudo" if t1 == "Crudo" and t2 == "Crudo" else (
                "Derivado x Derivado" if t1 == "Derivado" and t2 == "Derivado" else "Crudo x Derivado"
            )
            pares.append(
                {
                    "var_1": c1,
                    "var_2": c2,
                    "tipo_cruce": cruce,
                    "spearman_rho": round(float(val), 4),
                    "abs_rho": abs(float(val)),
                }
            )

    res = pd.DataFrame(pares)
    if res.empty:
        return res
    return res.sort_values("abs_rho", ascending=False).head(top_n).drop(columns=["abs_rho"])


def calcular_vif(df: pd.DataFrame, cols: list[str], max_vars: int = 20) -> pd.DataFrame:
    """Estima VIF multivariable usando regresión lineal por cada columna."""
    cols_sub = cols[:max_vars]
    X = SimpleImputer(strategy="median").fit_transform(df[cols_sub])
    X = RobustScaler().fit_transform(X)

    vifs = []
    for i, col in enumerate(cols_sub):
        y_i = X[:, i]
        X_rest = np.delete(X, i, axis=1)
        X_rest_c = np.column_stack([np.ones(len(X_rest)), X_rest])
        beta, _, _, _ = np.linalg.lstsq(X_rest_c, y_i, rcond=None)
        y_hat = X_rest_c @ beta
        ss_res = float(np.sum((y_i - y_hat) ** 2))
        ss_tot = float(np.sum((y_i - y_i.mean()) ** 2))
        r2 = 1.0 - (ss_res / ss_tot) if ss_tot > 0 else 0.0
        vif = 1.0 / (1.0 - r2) if r2 < 0.9999 else 9999.0
        vifs.append({"variable": col, "vif": round(float(vif), 2), "r2_multivariable": round(float(r2), 4)})

    return pd.DataFrame(vifs).sort_values("vif", ascending=False)


def ejecutar_pca_diagnostico(df: pd.DataFrame, cols: list[str], n_components: int = 5) -> dict:
    """Aplica Yeo-Johnson + RobustScaler + PCA para diagnóstico 2D y 3D."""
    imp = SimpleImputer(strategy="median")
    pt = PowerTransformer(method="yeo-johnson")
    scaler = RobustScaler()

    X_imp = imp.fit_transform(df[cols])
    X_pt = pt.fit_transform(X_imp)
    X_scaled = scaler.fit_transform(X_pt)

    k = min(n_components, X_scaled.shape[1])
    pca = PCA(n_components=k, random_state=42)
    coords = pca.fit_transform(X_scaled)

    loadings = pd.DataFrame(
        pca.components_.T,
        index=cols,
        columns=[f"PC{i+1}" for i in range(k)],
    )
    proyeccion = pd.DataFrame(coords[:, : min(3, k)], columns=[f"PC{i+1}" for i in range(min(3, k))])
    proyeccion["atraso_7d_o_mas"] = df["atraso_7d_o_mas"].to_numpy()

    return {
        "varianza_explicada": [round(float(v), 4) for v in pca.explained_variance_ratio_],
        "varianza_acumulada": [round(float(v), 4) for v in np.cumsum(pca.explained_variance_ratio_)],
        "loadings": loadings,
        "proyeccion": proyeccion,
    }
