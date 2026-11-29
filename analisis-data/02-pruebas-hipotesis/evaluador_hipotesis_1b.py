"""Evaluador estadístico formal para la batería ampliada de hipótesis H1–H16."""

from __future__ import annotations

import numpy as np
import pandas as pd
from scipy.stats import chi2_contingency, ks_2samp, mannwhitneyu, spearmanr
from sklearn.feature_selection import mutual_info_classif

from config_hipotesis_1b import (
    ALPHA_FDR,
    FEATURES_1B_PATH,
    MIN_ABS_SPEARMAN,
    MIN_IV,
    MIN_KS,
    MIN_MI,
    MIN_MUESTRA,
    RANDOM_SEED,
    REPORTE_1B_PATH,
)
import sys
from pathlib import Path
sys.path.append(str(Path(__file__).resolve().parent))
from etapa5_laboratorio_hipotesis import _ajuste_fdr_bh, _calcular_iv_deciles


def _evaluar_grupo(df: pd.DataFrame, cols: list[str], target_col: str = "atraso_7d_o_mas") -> pd.DataFrame:
    """Evalúa un conjunto de variables frente al target con ajuste FDR."""
    filas = []
    for col in cols:
        sub = df[[col, target_col]].dropna()
        n = len(sub)
        if n < MIN_MUESTRA or sub[col].nunique() < 3:
            filas.append(
                {
                    "variable": col,
                    "n": int(n),
                    "spearman_rho": 0.0,
                    "iv": 0.0,
                    "ks": 0.0,
                    "mi": 0.0,
                    "p_mw": 1.0,
                    "estado": "DESCARTADA",
                    "motivo": f"Muestra o varianza insuficiente (n={n})",
                }
            )
            continue

        x = sub[col].to_numpy(dtype=float)
        y = sub[target_col].to_numpy(dtype=int)
        x1, x0 = x[y == 1], x[y == 0]
        if len(x1) < 20 or len(x0) < 20:
            continue

        rho, _ = spearmanr(x, y)
        _, p_mw = mannwhitneyu(x1, x0, alternative="two-sided")
        ks_val, _ = ks_2samp(x1, x0)
        mi = float(mutual_info_classif(x[:, None], y, random_state=RANDOM_SEED)[0])
        iv, _ = _calcular_iv_deciles(sub[col], sub[target_col])

        filas.append(
            {
                "variable": col,
                "n": int(n),
                "spearman_rho": round(float(rho), 4),
                "iv": round(iv, 4),
                "ks": round(float(ks_val), 4),
                "mi": round(mi, 4),
                "p_mw": float(p_mw),
                "estado": "PENDIENTE",
                "motivo": "",
            }
        )

    res = pd.DataFrame(filas)
    mask = res["estado"] == "PENDIENTE"
    if mask.any():
        res.loc[mask, "p_adj_fdr"] = _ajuste_fdr_bh(res.loc[mask, "p_mw"].to_numpy())
        for idx in res[mask].index:
            r = res.loc[idx]
            sig_ok = r["p_adj_fdr"] < ALPHA_FDR
            ef_ok = (
                abs(r["spearman_rho"]) >= MIN_ABS_SPEARMAN
                or r["iv"] >= MIN_IV
                or r["ks"] >= MIN_KS
                or r["mi"] >= MIN_MI
            )
            if sig_ok and ef_ok:
                res.loc[idx, "estado"] = "ACEPTADA"
                res.loc[idx, "motivo"] = "Significancia FDR y tamaño de efecto válidos"
            else:
                res.loc[idx, "estado"] = "DESCARTADA"
                res.loc[idx, "motivo"] = "No supera FDR" if not sig_ok else "Efecto práctico insuficiente"
    else:
        res["p_adj_fdr"] = 1.0

    return res.sort_values(["estado", "iv", "ks"], ascending=[True, False, False])


def _evaluar_macrozona_directa(df: pd.DataFrame) -> tuple[pd.DataFrame, dict]:
    """Prueba Chi-cuadrado y tasas de atraso por macro-zona dominante."""
    sub = df[df["macrozona_dom_28d"].notna() & (df["macrozona_dom_28d"] != "Desconocida")].copy()
    tabla = pd.crosstab(sub["macrozona_dom_28d"], sub["atraso_7d_o_mas"])
    chi2, p_val, dof, _ = chi2_contingency(tabla)

    resumen = sub.groupby("macrozona_dom_28d").agg(
        cuotas=("atraso_7d_o_mas", "count"),
        atrasos=("atraso_7d_o_mas", "sum"),
        tasa_atraso_pct=("atraso_7d_o_mas", lambda s: round(100.0 * s.mean(), 2)),
        vel_media=("h6a_frac_vel_lenta_28d", "mean"),
    ).reset_index().sort_values("tasa_atraso_pct", ascending=False)

    return resumen, {"chi2": round(float(chi2), 3), "p_val": float(p_val), "dof": int(dof)}


def _evaluar_mal_uso_vs_paradas(df: pd.DataFrame) -> pd.DataFrame:
    """Evalúa si las variables de mal uso se asocian con paradas prolongadas o batería baja."""
    pares = [
        ("h6b_bruscos_por_100km_28d", "h3_dias_detenido_28d"),
        ("h6b_bruscos_por_100km_28d", "h2_bat_ext_min_28d"),
        ("h6b_overspeed_por_100km_28d", "h3_dias_detenido_28d"),
        ("h12_mal_uso_noche_por_100km_28d", "h3_racha_detenido_28d"),
        ("h6a_frac_lenta_pico_28d", "h3_stop_hrs_dia_7d"),
        ("h8_celdas_unicas_med_28d", "h1_share_madrugada_28d"),
    ]
    filas = []
    for c1, c2 in pares:
        if c1 not in df or c2 not in df:
            continue
        sub = df[[c1, c2]].dropna()
        if len(sub) < 50:
            continue
        rho, p = spearmanr(sub[c1], sub[c2])
        filas.append(
            {
                "var_origen": c1,
                "var_destino": c2,
                "n": int(len(sub)),
                "spearman_rho": round(float(rho), 4),
                "p_val": float(p),
                "asociacion": "Significativa (p<0.05)" if p < 0.05 else "No significativa",
            }
        )
    return pd.DataFrame(filas)


def main() -> None:
    df = pd.read_parquet(FEATURES_1B_PATH)
    cols_h = sorted([c for c in df.columns if c.startswith(("h1_", "h2_", "h3_", "h4_", "h5_", "h6", "h7_", "h8_", "h10_", "h11_", "h12_", "h14_", "h15_", "h16_"))])

    res_global = _evaluar_grupo(df, cols_h)

    # H9: Aislamiento estricto de mora nueva (contratos al día previamente)
    df_al_dia = df[df["fin_tasa_atraso_prev"].fillna(0) == 0].copy()
    res_mora_nueva = _evaluar_grupo(df_al_dia, cols_h)

    mz_df, mz_stats = _evaluar_macrozona_directa(df)
    cruces_df = _evaluar_mal_uso_vs_paradas(df)

    acept_g = res_global[res_global["estado"] == "ACEPTADA"]
    descart_g = res_global[res_global["estado"] == "DESCARTADA"]
    acept_mn = res_mora_nueva[res_mora_nueva["estado"] == "ACEPTADA"]

    lineas = [
        "# Reporte de hipótesis ampliadas (Fase 1B: H1–H16)",
        "",
        f"- Muestra global observable: `{len(df)}` cuotas (`{df['atraso_7d_o_mas'].mean()*100:.2f} %` tasa de atraso).",
        f"- Subconjunto mora nueva (`fin_tasa_atraso_prev == 0`): `{len(df_al_dia)}` cuotas (`{df_al_dia['atraso_7d_o_mas'].mean()*100:.2f} %` tasa de atraso).",
        f"- Resumen global H1–H16: **`{len(acept_g)}` variables aceptadas** y **`{len(descart_g)}` descartadas**.",
        "",
        "## 1. Variables aceptadas en muestra global (FDR < 0.05 y efecto válido)",
        acept_g.to_markdown(index=False) if not acept_g.empty else "Ninguna.",
        "",
        "## 2. Variables descartadas en muestra global (top 20 por IV)",
        descart_g.head(20).to_markdown(index=False) if not descart_g.empty else "Ninguna.",
        "",
        "## 3. H8 — Prueba directa de macro-zona dominante frente a morosidad",
        f"- Prueba Chi-cuadrado: `chi2 = {mz_stats['chi2']}`, `dof = {mz_stats['dof']}`, `p = {mz_stats['p_val']:.4g}`.",
        "",
        mz_df.to_markdown(index=False),
        "",
        "## 4. H6B y cruces operativos (mal uso frente a detenciones, batería y zonas)",
        cruces_df.to_markdown(index=False) if not cruces_df.empty else "Sin cruces.",
        "",
        "## 5. H9 — Señales válidas exclusivamente en mora nueva (clientes al día)",
        f"- Variables aceptadas en mora nueva: `{len(acept_mn)}`.",
        acept_mn.to_markdown(index=False) if not acept_mn.empty else "Ninguna superó el umbral estricto en mora nueva.",
    ]

    REPORTE_1B_PATH.write_text("\n".join(lineas), encoding="utf-8")
    print(f"Reporte generado en {REPORTE_1B_PATH}")


if __name__ == "__main__":
    main()
