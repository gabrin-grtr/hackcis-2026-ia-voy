"""Servicio del entregable oficial de Millennium (codigo_cliente,fecha_corte,probabilidad).

Expone los registros para tabla, estadísticas agregadas y el CSV exacto
de la plantilla oficial, manteniendo separado el dataset completo interno.
"""

from __future__ import annotations

import os
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd

RUTA_DEFECTO = Path("data/processed/entregable_millennium_2026-11-01.csv")
FECHA_CORTE_DEFECTO = "2026-11-01"


def _nivel(prob: float) -> str:
    if prob >= 0.70:
        return "Crítico"
    if prob >= 0.45:
        return "Alto"
    if prob >= 0.20:
        return "Moderado"
    return "Bajo"


def cargar_tabla_entregable(entrada_respaldo: pd.DataFrame | None = None) -> tuple[pd.DataFrame, str]:
    """Carga el entregable oficial o construye un respaldo sintético desde `entrada_respaldo`."""
    ruta = Path(os.getenv("ENTREGABLE_RUTA", str(RUTA_DEFECTO)))
    if ruta.exists():
        df = pd.read_csv(ruta, usecols=["codigo_cliente", "fecha_corte", "probabilidad"])
        df["codigo_cliente"] = df["codigo_cliente"].astype(str)
        df["fecha_corte"] = df["fecha_corte"].astype(str)
        df["probabilidad"] = pd.to_numeric(df["probabilidad"], errors="coerce").fillna(0.0).clip(0.0, 1.0).round(4)
        return df.sort_values("codigo_cliente").reset_index(drop=True), ruta.name

    if entrada_respaldo is not None and not entrada_respaldo.empty:
        col_prob = "mod_prob_final_bloque1" if "mod_prob_final_bloque1" in entrada_respaldo.columns else "probabilidad"
        probs = pd.to_numeric(entrada_respaldo.get(col_prob, 0.25), errors="coerce").fillna(0.25)
        df = pd.DataFrame({
            "codigo_cliente": entrada_respaldo["codigo_cliente"].astype(str),
            "fecha_corte": FECHA_CORTE_DEFECTO,
            "probabilidad": probs.clip(0.0, 1.0).round(4),
        })
        df = df.groupby(["codigo_cliente", "fecha_corte"], as_index=False)["probabilidad"].max()
        return df.sort_values("codigo_cliente").reset_index(drop=True), "datos de demostración"

    return pd.DataFrame(columns=["codigo_cliente", "fecha_corte", "probabilidad"]), "vacío"


def resumen_entregable(df: pd.DataFrame, origen: str) -> dict[str, Any]:
    """Genera el payload JSON para tabla y estadísticas del frontend."""
    if df.empty:
        return {
            "fecha_corte": FECHA_CORTE_DEFECTO,
            "origen": origen,
            "columnas_csv": ["codigo_cliente", "fecha_corte", "probabilidad"],
            "estadisticas": {
                "total_clientes": 0,
                "probabilidad_media": 0.0,
                "probabilidad_mediana": 0.0,
                "probabilidad_p90": 0.0,
                "probabilidad_min": 0.0,
                "probabilidad_max": 0.0,
                "por_nivel": [],
                "histograma": [],
            },
            "registros": [],
        }

    probs = df["probabilidad"].to_numpy(float)
    niveles = df["probabilidad"].map(_nivel)
    orden_niveles = ["Crítico", "Alto", "Moderado", "Bajo"]
    conteos = niveles.value_counts()
    total = len(df)
    por_nivel = [
        {
            "nivel": niv,
            "cantidad": int(conteos.get(niv, 0)),
            "porcentaje": round(float(conteos.get(niv, 0)) / total * 100.0, 1),
        }
        for niv in orden_niveles
    ]

    bordes = [0.0, 0.2, 0.4, 0.6, 0.8, 1.0001]
    etiquetas = ["0-20 %", "20-40 %", "40-60 %", "60-80 %", "80-100 %"]
    hist, _ = np.histogram(probs, bins=bordes)
    histograma = [{"rango": etq, "cantidad": int(cnt)} for etq, cnt in zip(etiquetas, hist)]

    vista = df.copy()
    vista["nivel_riesgo"] = niveles
    vista = vista.sort_values(["probabilidad", "codigo_cliente"], ascending=[False, True]).reset_index(drop=True)

    return {
        "fecha_corte": str(df["fecha_corte"].iloc[0]),
        "origen": origen,
        "columnas_csv": ["codigo_cliente", "fecha_corte", "probabilidad"],
        "estadisticas": {
            "total_clientes": int(total),
            "probabilidad_media": round(float(np.mean(probs)), 4),
            "probabilidad_mediana": round(float(np.median(probs)), 4),
            "probabilidad_p90": round(float(np.percentile(probs, 90)), 4),
            "probabilidad_min": round(float(np.min(probs)), 4),
            "probabilidad_max": round(float(np.max(probs)), 4),
            "por_nivel": por_nivel,
            "histograma": histograma,
        },
        "registros": vista.to_dict("records"),
    }


def csv_entregable(df: pd.DataFrame) -> str:
    """Serializa el CSV oficial con exactamente las 3 columnas de la plantilla."""
    cols = ["codigo_cliente", "fecha_corte", "probabilidad"]
    return df[cols].sort_values("codigo_cliente").to_csv(index=False)
