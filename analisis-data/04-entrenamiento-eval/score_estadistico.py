"""Score estadístico transparente (sin IA) evaluado en validación cronológica.

Compara:
1. Baseline estadístico solo financiero (Leasing).
2. Score estadístico completo (Leasing + Taxeo + Rutas + Mecánica + curva en U).
3. Score estadístico enriquecido con interacciones binarias/ternarias/cuaternarias.
"""

from __future__ import annotations

from pathlib import Path
import numpy as np
import pandas as pd
from scipy.stats import rankdata, spearmanr
from sklearn.metrics import average_precision_score, roc_auc_score

MAESTRO_PATH = Path("data/features/dataset_maestro_limpio.parquet")
INTER_PATH = Path("data/features/interacciones_validadas.parquet")
REPORTE_SCORE_PATH = Path("analisis-data/04-entrenamiento-eval/REPORTE_SCORE_ESTADISTICO.md")

SEMANAS_TRAIN = {37, 38, 39, 40, 41}
SEMANAS_VAL = {42, 43}


def _recall_top_k(y_true: np.ndarray, y_score: np.ndarray, frac: float = 0.20) -> tuple[float, float]:
    """Calcula captura de atrasos reales y precisión dentro del top 20 % de riesgo."""
    n_top = max(int(np.ceil(len(y_true) * frac)), 1)
    idx_top = np.argsort(-y_score)[:n_top]
    tot_pos = max(int(y_true.sum()), 1)
    captura = float(y_true[idx_top].sum() / tot_pos)
    precision = float(y_true[idx_top].mean())
    return captura, precision


def _ajustar_pesos_estadisticos(df_tr: pd.DataFrame, cols: list[str]) -> tuple[dict[str, float], dict[str, float]]:
    """Calcula pesos estadísticos proporcionales a |Spearman|^2 en train."""
    y = df_tr["atraso_7d_o_mas"].to_numpy(dtype=float)
    medianas = {}
    pesos = {}
    for c in cols:
        med = float(df_tr[c].median()) if df_tr[c].notna().any() else 0.0
        medianas[c] = med
        s = df_tr[c].fillna(med).to_numpy(dtype=float)
        if np.std(s) < 1e-9:
            continue
        rho, p = spearmanr(s, y)
        if np.isnan(rho) or p >= 0.05:
            continue
        # Peso con signo según dirección de riesgo
        pesos[c] = float(np.sign(rho) * (abs(rho) ** 1.5))
    return pesos, medianas


def _puntuar_score(df_target: pd.DataFrame, df_tr: pd.DataFrame, pesos: dict[str, float], medianas: dict[str, float]) -> np.ndarray:
    """Aplica z-score robusto de train y suma ponderada."""
    score = np.zeros(len(df_target), dtype=float)
    for c, w in pesos.items():
        med = medianas[c]
        s_tr = df_tr[c].fillna(med).to_numpy(dtype=float)
        q25, q75 = np.percentile(s_tr, [25, 75])
        iqr = max(q75 - q25, float(np.std(s_tr)), 1e-6)
        z = np.clip((df_target[c].fillna(med).to_numpy(dtype=float) - med) / iqr, -3.0, 3.0)
        score += w * z
    return score


def _evaluar_modelo(nombre: str, y_val: np.ndarray, score_val: np.ndarray, mask_al_dia: np.ndarray) -> dict:
    cap_20, prec_20 = _recall_top_k(y_val, score_val, 0.20)
    auc = float(roc_auc_score(y_val, score_val))
    ap = float(average_precision_score(y_val, score_val))
    cap_mn, prec_mn = _recall_top_k(y_val[mask_al_dia], score_val[mask_al_dia], 0.20)
    auc_mn = float(roc_auc_score(y_val[mask_al_dia], score_val[mask_al_dia]))
    return {
        "Modelo estadístico": nombre,
        "Captura Top 20 %": f"{100 * cap_20:.2f} %",
        "Precisión Top 20 %": f"{100 * prec_20:.2f} %",
        "AUC-ROC": round(auc, 4),
        "PR-AUC": round(ap, 4),
        "Captura Top 20 % (Al día)": f"{100 * cap_mn:.2f} %",
        "AUC (Al día)": round(auc_mn, 4),
    }


def main() -> None:
    df = pd.read_parquet(MAESTRO_PATH)
    if INTER_PATH.exists():
        inter = pd.read_parquet(INTER_PATH)
        cols_inter = [c for c in inter.columns if c.startswith("inter_")]
        df = df.merge(
            inter[["codigo_cliente", "num_cuota", "fecha_esperada"] + cols_inter],
            on=["codigo_cliente", "num_cuota", "fecha_esperada"],
            how="left",
        )
    else:
        cols_inter = []

    # Añadir término algebraico en U para el ritmo semanal frente al mes
    df["ruta_desviacion_ritmo_normal_U"] = (df["ruta_ritmo_km_semanal_frente_a_mes"] - 1.0).abs()

    tr = df[df["semana_iso"].isin(SEMANAS_TRAIN)].copy()
    val = df[df["semana_iso"].isin(SEMANAS_VAL)].copy()
    y_val = val["atraso_7d_o_mas"].to_numpy(dtype=int)
    mask_al_dia = (val["leasing_tasa_incumplimiento_previo"].fillna(0) == 0).to_numpy()

    cols_fin = [c for c in df.columns if c.startswith("leasing_")]
    cols_gps_y_fin = [
        c for c in df.columns
        if pd.api.types.is_numeric_dtype(df[c])
        and c not in ("num_cuota", "semana_iso", "target_observable", "atraso_7d_o_mas")
        and not c.startswith("inter_")
    ]
    cols_completo = cols_gps_y_fin + cols_inter

    resultados = []
    for nombre, cols in [
        ("1. Baseline solo financiero (Leasing)", cols_fin),
        ("2. Score estadístico (Leasing + GPS + curva U)", cols_gps_y_fin),
        ("3. Score estadístico + Interacciones (ord 2-4)", cols_completo),
    ]:
        pesos, med = _ajustar_pesos_estadisticos(tr, cols)
        sc_val = _puntuar_score(val, tr, pesos, med)
        resultados.append(_evaluar_modelo(nombre, y_val, sc_val, mask_al_dia))

    res_df = pd.DataFrame(resultados)
    lineas = [
        "# Evaluación de algoritmo estadístico sin IA (validación cronológica)",
        "",
        f"- Entrenamiento estadístico de pesos: semanas `37–41` (`{len(tr)}` cuotas).",
        f"- Validación cronológica ciega: semanas `42–43` (`{len(val)}` cuotas, tasa base de atraso `{100 * y_val.mean():.2f} %`; `{int(mask_al_dia.sum())}` cuotas al día con tasa `{100 * y_val[mask_al_dia].mean():.2f} %`).",
        "",
        res_df.to_markdown(index=False),
    ]
    REPORTE_SCORE_PATH.write_text("\n".join(lineas), encoding="utf-8")
    print(res_df.to_string(index=False))


if __name__ == "__main__":
    main()
