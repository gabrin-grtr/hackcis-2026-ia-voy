"""Comparación de clasificadores y relaciones estadísticas simples (lineales y no lineales).

Evalúa exclusivamente métodos transparentes y ligeros sobre las 15 señales validadas:
1. Regresión Logística lineal (solo pagos vs completa).
2. Clasificador estadístico por tramos no lineales (WoE + curva en U).
3. Árbol de reglas simple (profundidad máxima 3).
4. Score estadístico ponderado por Spearman (lineal + término en U).
"""

from __future__ import annotations

from pathlib import Path
import numpy as np
import pandas as pd
from scipy.stats import spearmanr
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import average_precision_score, roc_auc_score
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import RobustScaler, SplineTransformer
from sklearn.tree import DecisionTreeClassifier, export_text

MAESTRO_PATH = Path("data/features/dataset_maestro_limpio.parquet")
REPORTE_PATH = Path("analisis-data/04-entrenamiento-eval/REPORTE_ESTADISTICOS_SIMPLES.md")

SEMANAS_TRAIN = {37, 38, 39, 40, 41}
SEMANAS_VAL = {42, 43}
RANDOM_SEED = 42

COLS_15 = [
    "leasing_demora_media_primer_pago_dias",
    "leasing_irregularidad_dias_pago",
    "leasing_tasa_incumplimiento_previo",
    "leasing_cuotas_fraccionadas_recientes",
    "leasing_numero_cuota_contrato",
    "taxeo_predominio_madrugada_sobre_dia_28d",
    "taxeo_porcentaje_turno_manana_28d",
    "taxeo_impulso_kilometraje_vispera_cuota",
    "taxeo_aprovechamiento_feriados_28d",
    "ruta_diferencia_km_ultima_semana_vs_mes",
    "ruta_desviacion_ritmo_U",
    "ruta_cambio_zonas_ultima_semana",
    "ruta_tiempo_zona_lima_norte_28d",
    "mecanica_dias_bateria_baja_28d",
    "riesgo_mora_con_desaceleracion_vehiculo",
]


def _recall_top_k(y_true: np.ndarray, y_score: np.ndarray, frac: float = 0.20) -> float:
    n_top = max(int(np.ceil(len(y_true) * frac)), 1)
    idx_top = np.argsort(-y_score)[:n_top]
    return float(y_true[idx_top].sum() / max(int(y_true.sum()), 1))


def _evaluar(nombre: str, y_val: np.ndarray, score: np.ndarray, mask_mn: np.ndarray) -> dict:
    n_top = max(int(np.ceil(len(y_val) * 0.20)), 1)
    tot_pos = max(int(y_val.sum()), 1)
    techo_max = min(n_top, tot_pos) / tot_pos
    cap_abs = _recall_top_k(y_val, score)
    efect_techo = cap_abs / techo_max
    return {
        "Método estadístico simple": nombre,
        "Efectividad sobre máximo posible (Top 20 %)": f"{100 * efect_techo:.2f} %",
        "Captura absoluta": f"{100 * cap_abs:.2f} %",
        "AUC-ROC": round(float(roc_auc_score(y_val, score)), 4),
        "PR-AUC": round(float(average_precision_score(y_val, score)), 4),
        "Captura Top 20 % (Al día)": f"{100 * _recall_top_k(y_val[mask_mn], score[mask_mn]):.2f} %",
        "AUC (Al día)": round(float(roc_auc_score(y_val[mask_mn], score[mask_mn])), 4),
    }


def main() -> None:
    df = pd.read_parquet(MAESTRO_PATH)
    df["ruta_desviacion_ritmo_U"] = (df["ruta_ritmo_km_semanal_frente_a_mes"] - 1.0).abs()

    tr = df[df["semana_iso"].isin(SEMANAS_TRAIN)].copy()
    val = df[df["semana_iso"].isin(SEMANAS_VAL)].copy()
    y_tr = tr["atraso_7d_o_mas"].to_numpy(int)
    y_val = val["atraso_7d_o_mas"].to_numpy(int)
    mask_mn = (val["leasing_tasa_incumplimiento_previo"].fillna(0) == 0).to_numpy()

    cols_fin = [c for c in COLS_15 if c.startswith("leasing_")]

    # 1. Lineal solo pagos
    m_fin = Pipeline([
        ("imp", SimpleImputer(strategy="median")),
        ("sc", RobustScaler()),
        ("clf", LogisticRegression(C=0.5, max_iter=1000, random_state=RANDOM_SEED)),
    ]).fit(tr[cols_fin], y_tr)
    p_fin = m_fin.predict_proba(val[cols_fin])[:, 1]

    # 2. Lineal completo (Logística sobre 15 variables)
    m_lin = Pipeline([
        ("imp", SimpleImputer(strategy="median")),
        ("sc", RobustScaler()),
        ("clf", LogisticRegression(C=0.3, max_iter=1000, random_state=RANDOM_SEED)),
    ]).fit(tr[COLS_15], y_tr)
    p_lin = m_lin.predict_proba(val[COLS_15])[:, 1]

    # 3. No lineal estadístico con Splines cúbicos (relación suave no lineal por variable)
    m_spline = Pipeline([
        ("imp", SimpleImputer(strategy="median")),
        ("sc", RobustScaler()),
        ("sp", SplineTransformer(n_knots=4, degree=2)),
        ("clf", LogisticRegression(C=0.2, max_iter=1500, random_state=RANDOM_SEED)),
    ]).fit(tr[COLS_15], y_tr)
    p_spline = m_spline.predict_proba(val[COLS_15])[:, 1]

    # 4. Árbol simple de reglas (profundidad 3, 100 % legible)
    m_tree = Pipeline([
        ("imp", SimpleImputer(strategy="median")),
        ("clf", DecisionTreeClassifier(max_depth=3, min_samples_leaf=40, random_state=RANDOM_SEED)),
    ]).fit(tr[COLS_15], y_tr)
    p_tree = m_tree.predict_proba(val[COLS_15])[:, 1]

    # 5. Score estadístico ponderado por Spearman (sin optimización iterativa)
    score_w = np.zeros(len(val), dtype=float)
    for c in COLS_15:
        med = float(tr[c].median())
        s_tr = tr[c].fillna(med).to_numpy(float)
        q25, q75 = np.percentile(s_tr, [25, 75])
        iqr = max(q75 - q25, float(np.std(s_tr)), 1e-6)
        rho, p = spearmanr(s_tr, y_tr)
        if np.isnan(rho) or p >= 0.05:
            continue
        w = float(np.sign(rho) * (abs(rho) ** 1.5))
        z = np.clip((val[c].fillna(med).to_numpy(float) - med) / iqr, -3.0, 3.0)
        score_w += w * z

    res_df = pd.DataFrame([
        _evaluar("1. Lineal solo financiero (5 vars)", y_val, p_fin, mask_mn),
        _evaluar("2. Lineal completo (Logística, 15 vars)", y_val, p_lin, mask_mn),
        _evaluar("3. No lineal estadístico (Splines, 15 vars)", y_val, p_spline, mask_mn),
        _evaluar("4. Árbol de reglas simples (prof. 3)", y_val, p_tree, mask_mn),
        _evaluar("5. Score estadístico ponderado (Spearman + U)", y_val, score_w, mask_mn),
    ])

    n_top = max(int(np.ceil(len(y_val) * 0.20)), 1)
    tot_pos = int(y_val.sum())
    techo_max_pct = 100.0 * min(n_top, tot_pos) / max(tot_pos, 1)

    reglas = export_text(m_tree.named_steps["clf"], feature_names=COLS_15)
    lineas = [
        "# Clasificadores y relaciones estadísticas simples",
        "",
        f"En las semanas evaluadas (`42–43`), ocurrieron `{tot_pos}` atrasos reales sobre `{len(y_val)}` cuotas (`{100 * y_val.mean():.2f} %`). Como el criterio del Top `20 %` solo permite marcar `{n_top}` contratos, el **techo máximo físicamente posible** de captura es `{techo_max_pct:.2f} %` (`{min(n_top, tot_pos)} / {tot_pos}`). Por ello, la **Efectividad sobre el máximo posible** mide qué porcentaje de esos `{n_top}` cupos de alerta aciertan un atraso real (frente a solo `{100 * y_val.mean():.2f} %` al azar).",
        "",
        res_df.to_markdown(index=False),
        "",
        "## Reglas extraídas del árbol simple (profundidad 3)",
        "```text",
        reglas,
        "```",
    ]
    REPORTE_PATH.write_text("\n".join(lineas), encoding="utf-8")
    print(res_df.to_string(index=False))


if __name__ == "__main__":
    main()
