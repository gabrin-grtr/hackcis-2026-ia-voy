"""Optimización del Bloque 1: vector de entrada compacto, compresión por sub-bloques
(PCA en grupos lineales colineales, preservación no lineal en U) y modelo de dos
especialistas para maximizar la captura en el Top 20 % frente al baseline de pagos.
"""

from __future__ import annotations

from pathlib import Path
import time
import numpy as np
import pandas as pd
from sklearn.decomposition import PCA
from sklearn.ensemble import ExtraTreesClassifier, HistGradientBoostingClassifier, RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import average_precision_score, roc_auc_score
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import RobustScaler

MAESTRO_PATH = Path("data/features/dataset_maestro_limpio.parquet")
REPORTE_OPT_PATH = Path("analisis-data/04-entrenamiento-eval/REPORTE_OPTIMIZACION_BLOQUE1.md")

SEMANAS_TRAIN = {37, 38, 39, 40, 41}
SEMANAS_VAL = {42, 43}
RANDOM_SEED = 42


def _recall_top_k(y_true: np.ndarray, y_score: np.ndarray, frac: float = 0.20) -> tuple[float, float]:
    n_top = max(int(np.ceil(len(y_true) * frac)), 1)
    idx_top = np.argsort(-y_score)[:n_top]
    tot_pos = max(int(y_true.sum()), 1)
    return float(y_true[idx_top].sum() / tot_pos), float(y_true[idx_top].mean())


def construir_vector_compacto(tr: pd.DataFrame, val: pd.DataFrame) -> tuple[pd.DataFrame, pd.DataFrame]:
    """Colapsa sub-bloques lineales colineales con PCA (1 componente) y mantiene no linealidades."""
    sub_bloques_pca = {
        "pca_turno_madrugada": [
            "taxeo_predominio_madrugada_sobre_dia_28d",
            "taxeo_porcentaje_manejo_madrugada_28d",
            "taxeo_actividad_madrugada_28d",
            "taxeo_porcentaje_turno_manana_28d",
            "taxeo_porcentaje_turno_tarde_28d",
        ],
        "pca_salud_electrica": [
            "mecanica_voltaje_min_bateria_principal_28d",
            "mecanica_voltaje_min_bateria_respaldo_28d",
            "mecanica_dias_bateria_baja_28d",
        ],
        "pca_zona_riesgo": [
            "ruta_tiempo_zona_lima_norte_28d",
            "ruta_tiempo_zona_callao_oeste_28d",
            "ruta_tiempo_zona_lima_centro_28d",
        ],
    }

    X_tr = pd.DataFrame(index=tr.index)
    X_val = pd.DataFrame(index=val.index)

    # 1. Variables financieras base (5 compactas)
    cols_fin = [
        "leasing_demora_media_primer_pago_dias",
        "leasing_irregularidad_dias_pago",
        "leasing_tasa_incumplimiento_previo",
        "leasing_atrasos_ultimas_2_cuotas",
        "leasing_cuotas_fraccionadas_recientes",
        "leasing_numero_cuota_contrato",
    ]
    for c in cols_fin:
        X_tr[c] = tr[c]
        X_val[c] = val[c]

    # 2. Compresión PCA por cada sub-bloque lineal homogéneo (ajustado solo en train)
    for nombre_pc, cols in sub_bloques_pca.items():
        pipe_pca = Pipeline([
            ("imp", SimpleImputer(strategy="median")),
            ("sc", RobustScaler()),
            ("pca", PCA(n_components=1, random_state=RANDOM_SEED)),
        ])
        X_tr[nombre_pc] = pipe_pca.fit_transform(tr[cols]).ravel()
        X_val[nombre_pc] = pipe_pca.transform(val[cols]).ravel()

    # 3. Señales no lineales y de cambio preservadas directamente (no colapsadas con PCA)
    cols_no_lineales = [
        "ruta_diferencia_km_ultima_semana_vs_mes",
        "ruta_ritmo_km_semanal_frente_a_mes",
        "ruta_tendencia_diaria_km_28d",
        "ruta_cambio_zonas_ultima_semana",
        "taxeo_impulso_kilometraje_vispera_cuota",
        "taxeo_aprovechamiento_feriados_28d",
        "mecanica_desgaste_nocturno_por_100km_28d",
        "riesgo_mora_con_desaceleracion_vehiculo",
    ]
    for c in cols_no_lineales:
        X_tr[c] = tr[c]
        X_val[c] = val[c]

    # Término explícito en U para el ritmo operativo
    X_tr["ruta_desviacion_ritmo_U"] = (tr["ruta_ritmo_km_semanal_frente_a_mes"] - 1.0).abs()
    X_val["ruta_desviacion_ritmo_U"] = (val["ruta_ritmo_km_semanal_frente_a_mes"] - 1.0).abs()

    return X_tr, X_val


def main() -> None:
    df = pd.read_parquet(MAESTRO_PATH)
    tr = df[df["semana_iso"].isin(SEMANAS_TRAIN)].copy()
    val = df[df["semana_iso"].isin(SEMANAS_VAL)].copy()

    y_tr = tr["atraso_7d_o_mas"].to_numpy(dtype=int)
    y_val = val["atraso_7d_o_mas"].to_numpy(dtype=int)
    mask_val_al_dia = (val["leasing_tasa_incumplimiento_previo"].fillna(0) == 0).to_numpy()
    mask_tr_al_dia = (tr["leasing_tasa_incumplimiento_previo"].fillna(0) == 0).to_numpy()

    X_tr, X_val = construir_vector_compacto(tr, val)
    cols_fin = [c for c in X_tr.columns if c.startswith("leasing_")]
    cols_gps_compacto = [c for c in X_tr.columns if not c.startswith("leasing_") or c == "leasing_numero_cuota_contrato"]

    # 1. Baseline solo financiero
    m_fin = Pipeline([
        ("imp", SimpleImputer(strategy="median")),
        ("sc", RobustScaler()),
        ("clf", LogisticRegression(C=0.5, max_iter=1000, random_state=RANDOM_SEED)),
    ])
    m_fin.fit(X_tr[cols_fin], y_tr)
    p_fin = m_fin.predict_proba(X_val[cols_fin])[:, 1]

    # 2. HistGradientBoosting sobre vector compacto (18 entradas frente a 35)
    m_hgb = HistGradientBoostingClassifier(
        max_iter=150, learning_rate=0.04, max_depth=4, min_samples_leaf=30, l2_regularization=3.0, random_state=RANDOM_SEED
    )
    m_hgb.fit(X_tr, y_tr)

    # 3. RandomForest regularizado sobre vector compacto
    m_rf = Pipeline([
        ("imp", SimpleImputer(strategy="median")),
        ("clf", RandomForestClassifier(n_estimators=400, max_depth=6, min_samples_leaf=18, random_state=RANDOM_SEED, n_jobs=-1)),
    ])
    m_rf.fit(X_tr, y_tr)

    # 4. Modelo de dos especialistas:
    #    - Especialista A (contratos al día): solo señales GPS + antigüedad (sin que tasa_atraso=0 lo bloquee)
    #    - Especialista B (contratos con demora/atraso previo): vector completo compacto
    m_esp_aldia = HistGradientBoostingClassifier(
        max_iter=100, learning_rate=0.04, max_depth=3, min_samples_leaf=35, l2_regularization=5.0, random_state=RANDOM_SEED
    )
    m_esp_aldia.fit(X_tr.loc[mask_tr_al_dia, cols_gps_compacto], y_tr[mask_tr_al_dia])

    t0 = time.perf_counter()
    p_hgb = m_hgb.predict_proba(X_val)[:, 1]
    p_rf = m_rf.predict_proba(X_val)[:, 1]
    p_ens_compacto = 0.50 * p_rf + 0.50 * p_hgb

    p_esp = p_ens_compacto.copy()
    p_esp_aldia = m_esp_aldia.predict_proba(X_val.loc[mask_val_al_dia, cols_gps_compacto])[:, 1]
    # Combinar señal del especialista GPS en contratos al día manteniendo calibración global
    p_esp[mask_val_al_dia] = 0.50 * p_ens_compacto[mask_val_al_dia] + 0.50 * p_esp_aldia
    ms_inferencia = (time.perf_counter() - t0) * 1000.0

    filas = []
    for nom, sc in [
        ("1. Baseline solo financiero (6 vars)", p_fin),
        ("2. HGB compacto (18 vars)", p_hgb),
        ("3. Random Forest compacto (18 vars)", p_rf),
        ("4. Ensamble RF+HGB compacto (18 vars)", p_ens_compacto),
        ("5. Ensamble + Especialista GPS al día", p_esp),
    ]:
        cap20, prec20 = _recall_top_k(y_val, sc, 0.20)
        cap_mn, _ = _recall_top_k(y_val[mask_val_al_dia], sc[mask_val_al_dia], 0.20)
        filas.append({
            "Modelo": nom,
            "Captura Top 20 %": f"{100 * cap20:.2f} %",
            "Precisión Top 20 %": f"{100 * prec20:.2f} %",
            "AUC-ROC": round(float(roc_auc_score(y_val, sc)), 4),
            "PR-AUC": round(float(average_precision_score(y_val, sc)), 4),
            "Captura Top 20 % (Al día)": f"{100 * cap_mn:.2f} %",
            "AUC (Al día)": round(float(roc_auc_score(y_val[mask_val_al_dia], sc[mask_val_al_dia])), 4),
        })

    res_df = pd.DataFrame(filas)
    lineas = [
        "# Optimización del Bloque 1: vector compacto y especialistas",
        "",
        f"- Dimensiones reducidas de `35` a **`{X_tr.shape[1]}` variables de entrada** (`6` financieras, `3` componentes PCA de sub-bloques lineales colineales y `9` señales no lineales/cambio).",
        f"- Tiempo de inferencia sobre `{len(val)}` cuotas: **`{ms_inferencia:.1f} ms`** (`{ms_inferencia / len(val):.3f} ms` por cuota).",
        "",
        res_df.to_markdown(index=False),
    ]
    REPORTE_OPT_PATH.write_text("\n".join(lineas), encoding="utf-8")
    print(res_df.to_string(index=False))
    print(f"\nTiempo inferencia ({len(val)} cuotas): {ms_inferencia:.1f} ms")


if __name__ == "__main__":
    main()
