"""Etapa 1: Auditoría de integridad, diagnóstico de ausencia y manejo de outliers."""

from __future__ import annotations

from typing import Any
import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest

from config_eda import (
    HORAS_MOTOR_MAX_DIA,
    KM_DIA_MAX_FISICO,
    RANDOM_SEED,
    VELOCIDAD_MAX_FISICA_KMH,
)


def auditar_esquemas(pagos: pd.DataFrame, gps: pd.DataFrame) -> dict[str, Any]:
    """Verifica cardinalidad, cobertura temporal y consistencia 1:1 entre fuentes."""
    unidades_pagos = set(pagos["codigo_unidad"].dropna().unique())
    unidades_gps = set(gps["codigo_unidad"].dropna().unique())

    return {
        "pagos_filas": int(len(pagos)),
        "pagos_observables": int(pagos["target_observable"].sum()),
        "clientes_unicos": int(pagos["codigo_cliente"].nunique()),
        "unidades_en_pagos": len(unidades_pagos),
        "unidades_en_gps": len(unidades_gps),
        "unidades_cruzadas": len(unidades_pagos & unidades_gps),
        "gps_filas_diarias": int(len(gps)),
        "gps_dias_con_cobertura": int(gps["cobertura_descarga"].sum()),
        "gps_fecha_min": str(gps["dia"].min()),
        "gps_fecha_max": str(gps["dia"].max()),
    }


def diagnosticar_missing_gps(gps: pd.DataFrame) -> pd.DataFrame:
    """Clasifica ausencias en GPS: tiempo ciego (sin reportes) vs ausencia de sensor."""
    cov = gps[gps["cobertura_descarga"] == 1].copy()
    filas = []
    for col in cov.columns:
        if col in ("dia", "codigo_unidad", "cobertura_descarga", "sin_reportes"):
            continue
        n_total = len(cov)
        n_na = int(cov[col].isna().sum())
        n_na_con_senal = int(cov.loc[cov["sin_reportes"] == 0, col].isna().sum())
        n_con_senal = int((cov["sin_reportes"] == 0).sum())
        filas.append(
            {
                "variable": col,
                "na_total_pct": round(100.0 * n_na / max(n_total, 1), 2),
                "na_con_senal_pct": round(100.0 * n_na_con_senal / max(n_con_senal, 1), 2),
                "mecanismo_probable": (
                    "Tiempo ciego (sin transmisión)"
                    if n_na_con_senal == 0 and n_na > 0
                    else ("Ausencia estructural de sensor" if n_na_con_senal > 0 else "Completa")
                ),
            }
        )
    return pd.DataFrame(filas).sort_values("na_total_pct", ascending=False)


def detectar_y_tratar_outliers_gps(gps: pd.DataFrame) -> tuple[pd.DataFrame, pd.DataFrame]:
    """Aplica filtros físicos, MAD/IQR e Isolation Forest sobre días con señal activa."""
    df = gps.copy()
    reporte = []

    reglas_fisicas = {
        "velocidad_max": (0.0, VELOCIDAD_MAX_FISICA_KMH),
        "km_recorridos": (0.0, KM_DIA_MAX_FISICO),
        "horas_motor": (0.0, HORAS_MOTOR_MAX_DIA),
    }

    for col, (low, high) in reglas_fisicas.items():
        if col not in df.columns:
            continue
        serie = df[col].dropna()
        if serie.empty:
            continue

        n_fisicos = int(((serie < low) | (serie > high)).sum())
        # Recorte físico estricto por imposibilidad de sensor
        df[col] = df[col].clip(lower=low, upper=high)

        # Diagnóstico robusto por IQR y Z-score modificado (MAD)
        q1, q3 = serie.quantile(0.25), serie.quantile(0.75)
        iqr = q3 - q1
        mediana = serie.median()
        mad = (serie - mediana).abs().median()
        n_iqr = int(((serie < q1 - 1.5 * iqr) | (serie > q3 + 1.5 * iqr)).sum()) if iqr > 0 else 0
        if mad > 0:
            z_mad = 0.6745 * (serie - mediana).abs() / mad
            n_mad = int((z_mad > 3.5).sum())
        else:
            n_mad = 0

        # Winsorization suave al percentil 99.5 solo para estabilizar análisis lineal
        p995 = float(df[col].quantile(0.995))
        df[f"{col}_wins"] = df[col].clip(upper=p995)

        reporte.append(
            {
                "variable": col,
                "anomalias_fisicas": n_fisicos,
                "outliers_iqr": n_iqr,
                "outliers_mad_3_5": n_mad,
                "p995_winsor": round(p995, 2),
            }
        )

    # Detección multivariada con Isolation Forest sobre actividad válida
    cols_iso = [c for c in ["km_recorridos", "velocidad_media", "velocidad_max", "fraccion_movimiento_vel"] if c in df.columns]
    valid = df.loc[df["sin_reportes"] == 0, cols_iso].dropna()
    df["outlier_multivariado_iforest"] = 0
    if len(valid) >= 50:
        iso = IsolationForest(contamination=0.02, random_state=RANDOM_SEED)
        preds = iso.fit_predict(valid)
        df.loc[valid.index, "outlier_multivariado_iforest"] = (preds == -1).astype(int)

    return df, pd.DataFrame(reporte)
