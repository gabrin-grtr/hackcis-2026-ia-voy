"""Entrenamiento comparativo de modelos de IA frente al baseline financiero y score estadístico.

Validación cronológica estricta:
- Entrenamiento: semanas ISO 37–41
- Validación ciega: semanas ISO 42–43 (completamente fuera de muestra)
"""

from __future__ import annotations

from pathlib import Path
import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingClassifier, RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.inspection import permutation_importance
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import average_precision_score, roc_auc_score
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import PowerTransformer, RobustScaler

MAESTRO_PATH = Path("data/features/dataset_maestro_limpio.parquet")
REPORTE_IA_PATH = Path("analisis-data/04-entrenamiento-eval/REPORTE_MODELOS_IA.md")

SEMANAS_TRAIN = {37, 38, 39, 40, 41}
SEMANAS_VAL = {42, 43}
RANDOM_SEED = 42


def _recall_top_k(y_true: np.ndarray, y_score: np.ndarray, frac: float = 0.20) -> tuple[float, float]:
    n_top = max(int(np.ceil(len(y_true) * frac)), 1)
    idx_top = np.argsort(-y_score)[:n_top]
    tot_pos = max(int(y_true.sum()), 1)
    return float(y_true[idx_top].sum() / tot_pos), float(y_true[idx_top].mean())


def _evaluar(nombre: str, y_val: np.ndarray, probs: np.ndarray, mask_al_dia: np.ndarray) -> dict:
    cap_20, prec_20 = _recall_top_k(y_val, probs, 0.20)
    auc = float(roc_auc_score(y_val, probs))
    ap = float(average_precision_score(y_val, probs))
    cap_mn, _ = _recall_top_k(y_val[mask_al_dia], probs[mask_al_dia], 0.20)
    auc_mn = float(roc_auc_score(y_val[mask_al_dia], probs[mask_al_dia]))
    return {
        "Modelo": nombre,
        "Captura Top 20 %": f"{100 * cap_20:.2f} %",
        "Precisión Top 20 %": f"{100 * prec_20:.2f} %",
        "AUC-ROC": round(auc, 4),
        "PR-AUC": round(ap, 4),
        "Captura Top 20 % (Al día)": f"{100 * cap_mn:.2f} %",
        "AUC (Al día)": round(auc_mn, 4),
    }


def main() -> None:
    df = pd.read_parquet(MAESTRO_PATH)
    # Término explícito para capturar la relación en U del ritmo semanal
    df["ruta_desviacion_ritmo_normal_U"] = (df["ruta_ritmo_km_semanal_frente_a_mes"] - 1.0).abs()

    tr = df[df["semana_iso"].isin(SEMANAS_TRAIN)].copy()
    val = df[df["semana_iso"].isin(SEMANAS_VAL)].copy()

    y_tr = tr["atraso_7d_o_mas"].to_numpy(dtype=int)
    y_val = val["atraso_7d_o_mas"].to_numpy(dtype=int)
    mask_al_dia = (val["leasing_tasa_incumplimiento_previo"].fillna(0) == 0).to_numpy()

    cols_fin = [c for c in df.columns if c.startswith("leasing_")]
    cols_all = [
        c for c in df.columns
        if pd.api.types.is_numeric_dtype(df[c])
        and c not in ("num_cuota", "semana_iso", "target_observable", "atraso_7d_o_mas")
    ]

    # 1. Baseline Logística solo financiero
    pipe_fin = Pipeline([
        ("imp", SimpleImputer(strategy="median")),
        ("pt", PowerTransformer(method="yeo-johnson")),
        ("sc", RobustScaler()),
        ("clf", LogisticRegression(C=0.5, max_iter=1000, random_state=RANDOM_SEED)),
    ])
    pipe_fin.fit(tr[cols_fin], y_tr)
    p_fin = pipe_fin.predict_proba(val[cols_fin])[:, 1]

    # 2. Regresión Logística completa (Leasing + GPS + curva U)
    pipe_lr = Pipeline([
        ("imp", SimpleImputer(strategy="median")),
        ("pt", PowerTransformer(method="yeo-johnson")),
        ("sc", RobustScaler()),
        ("clf", LogisticRegression(C=0.3, max_iter=1000, random_state=RANDOM_SEED)),
    ])
    pipe_lr.fit(tr[cols_all], y_tr)
    p_lr = pipe_lr.predict_proba(val[cols_all])[:, 1]

    # 3. Random Forest completo
    pipe_rf = Pipeline([
        ("imp", SimpleImputer(strategy="median")),
        ("clf", RandomForestClassifier(
            n_estimators=350,
            max_depth=7,
            min_samples_leaf=20,
            class_weight="balanced_subsample",
            random_state=RANDOM_SEED,
            n_jobs=-1,
        )),
    ])
    pipe_rf.fit(tr[cols_all], y_tr)
    p_rf = pipe_rf.predict_proba(val[cols_all])[:, 1]

    # 4. HistGradientBoosting completo (maneja NaNs nativamente sin imputación)
    hgb = HistGradientBoostingClassifier(
        max_iter=160,
        learning_rate=0.04,
        max_depth=4,
        min_samples_leaf=35,
        l2_regularization=2.0,
        random_state=RANDOM_SEED,
    )
    hgb.fit(tr[cols_all], y_tr)
    p_hgb = hgb.predict_proba(val[cols_all])[:, 1]

    # 5. Ensamble híbrido (HistGradientBoosting + Regresión Logística)
    p_ens = 0.55 * p_hgb + 0.45 * p_lr

    resultados = [
        _evaluar("1. Baseline solo financiero (Logística)", y_val, p_fin, mask_al_dia),
        _evaluar("2. Regresión Logística (Leasing + GPS + U)", y_val, p_lr, mask_al_dia),
        _evaluar("3. Random Forest (Leasing + GPS + U)", y_val, p_rf, mask_al_dia),
        _evaluar("4. HistGradientBoosting (Leasing + GPS + U)", y_val, p_hgb, mask_al_dia),
        _evaluar("5. Ensamble HGB + Logística (Leasing + GPS + U)", y_val, p_ens, mask_al_dia),
    ]
    res_df = pd.DataFrame(resultados)

    # Importancia por permutación sobre validación ciega para el modelo HGB
    perm = permutation_importance(hgb, val[cols_all], y_val, n_repeats=10, random_state=RANDOM_SEED, scoring="roc_auc")
    imp_df = pd.DataFrame({
        "Variable": cols_all,
        "Importancia_AUC_media": np.round(perm.importances_mean, 5),
        "DE": np.round(perm.importances_std, 5),
    }).sort_values("Importancia_AUC_media", ascending=False)

    lineas = [
        "# Comparación de modelos de IA frente al baseline financiero",
        "",
        f"- Entrenamiento: semanas `37–41` (`{len(tr)}` cuotas).",
        f"- Validación cronológica ciega: semanas `42–43` (`{len(val)}` cuotas, `{int(mask_al_dia.sum())}` al día).",
        "",
        "## Resultados en validación cronológica",
        res_df.to_markdown(index=False),
        "",
        "## Top 15 variables por importancia en validación (permutación AUC)",
        imp_df.head(15).to_markdown(index=False),
    ]
    REPORTE_IA_PATH.write_text("\n".join(lineas), encoding="utf-8")
    print(res_df.to_string(index=False))
    print("\nTop 10 variables por importancia:")
    print(imp_df.head(10).to_string(index=False))


if __name__ == "__main__":
    main()
