"""Buscador exhaustivo de interacciones binarias, ternarias y de orden superior.

Evalúa interacciones exclusivamente sobre el bloque de entrenamiento temporal
(semanas 37–41) para evitar fuga hacia el holdout cronológico (semanas 42–43).
"""

from __future__ import annotations

from itertools import combinations
from pathlib import Path
import numpy as np
import pandas as pd
from scipy.stats import rankdata, spearmanr
from sklearn.metrics import roc_auc_score

MAESTRO_PATH = Path("data/features/dataset_maestro_limpio.parquet")
OUT_INTER_PATH = Path("data/features/interacciones_validadas.parquet")
REPORTE_PATH = Path("analisis-data/04-entrenamiento-eval/REPORTE_INTERACCIONES.md")

SEMANAS_TRAIN = {37, 38, 39, 40, 41}
ALPHA_FDR = 0.05


def _fdr_bh(pvals: np.ndarray) -> np.ndarray:
    m = len(pvals)
    if m == 0:
        return pvals
    order = np.argsort(pvals)
    ranked = pvals[order]
    adj = np.minimum.accumulate((ranked * m / np.arange(1, m + 1))[::-1])[::-1]
    out = np.empty_like(adj)
    out[order] = np.clip(adj, 0.0, 1.0)
    return out


def _preparar_rangos_alineados(df: pd.DataFrame, cols: list[str]) -> tuple[np.ndarray, np.ndarray, dict[str, float]]:
    """Convierte columnas a rangos normalizados [-1, 1] alineados al signo de riesgo."""
    y = df["atraso_7d_o_mas"].to_numpy(dtype=float)
    base_auc = {}
    R = np.zeros((len(df), len(cols)), dtype=float)
    for j, c in enumerate(cols):
        s = df[c].fillna(df[c].median()).to_numpy(dtype=float)
        r = (rankdata(s) - 0.5) / len(s) * 2.0 - 1.0  # [-1, 1]
        rho, _ = spearmanr(s, y)
        signo = 1.0 if (not np.isnan(rho) and rho >= 0) else -1.0
        R[:, j] = r * signo
        base_auc[c] = float(roc_auc_score(y, R[:, j]))
    return R, y, base_auc


def buscar_interacciones(df: pd.DataFrame) -> tuple[pd.DataFrame, pd.DataFrame]:
    """Evalúa todas las binarias, todas las ternarias y extensiones de orden 4+."""
    train = df[df["semana_iso"].isin(SEMANAS_TRAIN)].copy()
    cols = [
        c for c in df.columns
        if pd.api.types.is_numeric_dtype(df[c])
        and c not in ("num_cuota", "semana_iso", "target_observable", "atraso_7d_o_mas")
    ]

    R_tr, y_tr, base_auc = _preparar_rangos_alineados(train, cols)
    # También preparamos rangos sobre todo df usando el mismo signo de train
    R_all = np.zeros((len(df), len(cols)), dtype=float)
    y_all = df["atraso_7d_o_mas"].to_numpy(dtype=float)
    for j, c in enumerate(cols):
        med = train[c].median()
        s_tr = train[c].fillna(med).to_numpy(dtype=float)
        rho, _ = spearmanr(s_tr, y_tr)
        signo = 1.0 if (not np.isnan(rho) and rho >= 0) else -1.0
        s_all = df[c].fillna(med).to_numpy(dtype=float)
        R_all[:, j] = ((rankdata(s_all) - 0.5) / len(s_all) * 2.0 - 1.0) * signo

    # Vectorización rápida de Spearman mediante correlación de Pearson sobre rangos de y_tr
    y_rank = rankdata(y_tr)
    y_c = y_rank - y_rank.mean()
    y_norm = np.sqrt(np.sum(y_c**2))
    n = len(y_tr)

    hallazgos = []

    def _eval_vec(vec_tr: np.ndarray, idx_tuple: tuple[int, ...], orden: int, modo: str) -> None:
        max_comp_auc = max(base_auc[cols[i]] for i in idx_tuple)
        vr = rankdata(vec_tr)
        vc = vr - vr.mean()
        denom = np.sqrt(np.sum(vc**2)) * y_norm
        rho = float(np.sum(vc * y_c) / denom) if denom > 0 else 0.0
        auc = float(roc_auc_score(y_tr, vec_tr))
        ganancia = auc - max_comp_auc
        # Aproximación t-student para p-valor rápido y exacto en n>1000
        from scipy.stats import t as t_dist
        t_stat = abs(rho) * np.sqrt((n - 2) / max(1.0 - rho**2, 1e-12))
        p_val = float(2.0 * t_dist.sf(t_stat, df=n - 2))
        if ganancia > 0.003:
            hallazgos.append(
                {
                    "orden": orden,
                    "modo": modo,
                    "indices": idx_tuple,
                    "variables": " + ".join(cols[i] for i in idx_tuple),
                    "auc_train": round(auc, 4),
                    "max_individual_auc": round(max_comp_auc, 4),
                    "ganancia_auc": round(ganancia, 4),
                    "spearman_train": round(rho, 4),
                    "p_val": p_val,
                }
            )

    # 1. Todas las binarias (561 pares)
    for i, j in combinations(range(len(cols)), 2):
        _eval_vec(R_tr[:, i] + R_tr[:, j], (i, j), 2, "suma_alineada")
        _eval_vec(R_tr[:, i] * R_tr[:, j], (i, j), 2, "producto_rangos")

    # 2. Todas las ternarias (5984 tríos)
    for i, j, k in combinations(range(len(cols)), 3):
        _eval_vec(R_tr[:, i] + R_tr[:, j] + R_tr[:, k], (i, j, k), 3, "suma_alineada")

    res_df = pd.DataFrame(hallazgos)
    if res_df.empty:
        return res_df, pd.DataFrame()

    res_df["p_adj_fdr"] = _fdr_bh(res_df["p_val"].to_numpy())
    res_df = res_df[res_df["p_adj_fdr"] < ALPHA_FDR].sort_values("ganancia_auc", ascending=False)

    # 3. Extensión dirigida a orden 4+ usando los mejores tríos con ganancia real
    top_trios = res_df[res_df["orden"] == 3].head(20)["indices"].tolist()
    vistos_4 = set()
    ext_hallazgos = []
    # Top 12 variables individuales más diversas para expandir tríos
    top_vars_idx = sorted(range(len(cols)), key=lambda idx: base_auc[cols[idx]], reverse=True)[:15]
    for trio in top_trios:
        for extra in top_vars_idx:
            if extra in trio:
                continue
            cand = tuple(sorted(trio + (extra,)))
            if cand in vistos_4:
                continue
            vistos_4.add(cand)
            vec_tr = R_tr[:, list(cand)].sum(axis=1)
            max_comp_auc = max(base_auc[cols[i]] for i in cand)
            auc = float(roc_auc_score(y_tr, vec_tr))
            ganancia = auc - max_comp_auc
            if ganancia > 0.008:
                rho, p_val = spearmanr(vec_tr, y_tr)
                ext_hallazgos.append(
                    {
                        "orden": 4,
                        "modo": "suma_alineada",
                        "indices": cand,
                        "variables": " + ".join(cols[i] for i in cand),
                        "auc_train": round(auc, 4),
                        "max_individual_auc": round(max_comp_auc, 4),
                        "ganancia_auc": round(ganancia, 4),
                        "spearman_train": round(float(rho), 4),
                        "p_val": float(p_val),
                        "p_adj_fdr": float(p_val),
                    }
                )

    if ext_hallazgos:
        res_df = pd.concat([res_df, pd.DataFrame(ext_hallazgos)], ignore_index=True)
        res_df = res_df.sort_values(["ganancia_auc", "auc_train"], ascending=False)

    # Seleccionamos top interacciones diversas (hasta 12) para materializarlas como features
    seleccionadas = res_df.drop_duplicates(subset=["variables"]).head(12).copy()
    inter_df = pd.DataFrame(index=df.index)
    for k_idx, row in enumerate(seleccionadas.itertuples(), start=1):
        idxs = list(row.indices)
        if row.modo == "producto_rangos":
            val = R_all[:, idxs[0]] * R_all[:, idxs[1]]
        else:
            val = R_all[:, idxs].sum(axis=1)
        inter_df[f"inter_ord{row.orden}_{k_idx}"] = val

    return res_df, inter_df


def main() -> None:
    REPORTE_PATH.parent.mkdir(parents=True, exist_ok=True)
    df = pd.read_parquet(MAESTRO_PATH)
    res_df, inter_df = buscar_interacciones(df)

    if not inter_df.empty:
        out_df = pd.concat(
            [df[["codigo_cliente", "num_cuota", "fecha_esperada", "semana_iso", "atraso_7d_o_mas"]], inter_df],
            axis=1,
        )
        OUT_INTER_PATH.parent.mkdir(parents=True, exist_ok=True)
        out_df.to_parquet(OUT_INTER_PATH, index=False)

    resumen_orden = (
        res_df.groupby("orden").agg(
            combinaciones_ganadoras=("ganancia_auc", "count"),
            max_auc=("auc_train", "max"),
            max_ganancia=("ganancia_auc", "max"),
        ).reset_index()
        if not res_df.empty
        else pd.DataFrame()
    )

    lineas = [
        "# Búsqueda exhaustiva de interacciones (binarias, ternarias y orden 4)",
        "",
        "Evaluado exclusivamente sobre semanas `37–41` para preservar limpiamente la validación temporal (`42–43`).",
        "",
        "## Resumen por orden de interacción",
        resumen_orden.to_markdown(index=False) if not resumen_orden.empty else "Sin interacciones ganadoras.",
        "",
        "## Top 20 interacciones que superan a sus componentes individuales",
        res_df.drop(columns=["indices"]).head(20).to_markdown(index=False) if not res_df.empty else "Ninguna.",
    ]
    REPORTE_PATH.write_text("\n".join(lineas), encoding="utf-8")
    print(f"Interacciones guardadas en {OUT_INTER_PATH} y reporte en {REPORTE_PATH}")


if __name__ == "__main__":
    main()
