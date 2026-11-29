"""Cupo prioritario semanal y orden de atención."""

from __future__ import annotations

from typing import Any, Mapping

import numpy as np
import pandas as pd


def marcar_cupo(df: pd.DataFrame, reglas: Mapping[str, Any]) -> pd.DataFrame:
    """Calcula el percentil semanal de riesgo y marca el cupo prioritario y el crítico.

    Se recalcula aquí para que un cambio de cupo en las reglas no dependa del Bloque 1.
    """
    cupo = reglas["cupo"]
    col_prob = cupo["columna_probabilidad"]
    col_semana = cupo["columna_semana"]
    if col_prob not in df.columns:
        raise ValueError(f"La entrada no tiene la columna de probabilidad «{col_prob}».")

    salida = df.copy()
    if col_semana in salida.columns:
        grupos = salida.groupby(col_semana)[col_prob]
    else:
        grupos = salida.assign(_grupo=0).groupby("_grupo")[col_prob]
    salida["percentil_semanal"] = grupos.rank(pct=True, method="first") * 100

    limite_cupo = 100 * (1 - cupo["fraccion_prioritaria"])
    limite_critico = 100 * (1 - cupo["fraccion_critica"])
    salida["en_cupo_prioritario"] = salida["percentil_semanal"] > limite_cupo
    salida["es_critico"] = salida["percentil_semanal"] > limite_critico
    salida["nivel_riesgo"] = np.select(
        [salida["es_critico"], salida["en_cupo_prioritario"], salida["percentil_semanal"] > 60],
        ["Crítico", "Alto", "Moderado"],
        default="Bajo",
    )
    return salida


def puntaje_prioridad(df: pd.DataFrame, reglas: Mapping[str, Any]) -> pd.Series:
    """Ordena por monto esperado en riesgo cuando existe el monto de la cuota; si no, por probabilidad."""
    prob = df[reglas["cupo"]["columna_probabilidad"]].astype(float)
    if "monto_cuota" in df.columns:
        return prob * pd.to_numeric(df["monto_cuota"], errors="coerce").fillna(0)
    return prob
