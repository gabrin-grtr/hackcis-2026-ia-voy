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
    en_cupo = salida["percentil_semanal"] > limite_cupo
    salida["es_critico"] = salida["percentil_semanal"] > limite_critico

    # Carril preventivo: los clientes al día casi nunca entran al cupo, que llenan quienes ya
    # tienen mora. Se reserva un cupo aparte para los de mayor riesgo entre los que nunca fallaron.
    preventivo = pd.Series(False, index=salida.index)
    fraccion_prev = cupo.get("fraccion_carril_preventivo", 0) or 0
    if fraccion_prev > 0 and "carril_cliente" in salida.columns:
        al_dia = salida["carril_cliente"].astype(str).str.lower().str.startswith("al d")
        llave = salida[col_semana] if col_semana in salida.columns else pd.Series(0, index=salida.index)
        pct_al_dia = salida[al_dia].groupby(llave[al_dia])[col_prob].rank(pct=True, method="first")
        preventivo.loc[pct_al_dia.index] = pct_al_dia > 1 - fraccion_prev
        preventivo &= ~en_cupo

    salida["en_carril_preventivo"] = preventivo
    salida["en_cupo_prioritario"] = en_cupo | preventivo
    salida["nivel_riesgo"] = np.select(
        [salida["es_critico"], en_cupo, preventivo, salida["percentil_semanal"] > 60],
        ["Crítico", "Alto", "Preventivo", "Moderado"],
        default="Bajo",
    )
    return salida


def puntaje_prioridad(df: pd.DataFrame, reglas: Mapping[str, Any]) -> pd.Series:
    """Ordena por monto esperado en riesgo cuando existe el monto de la cuota; si no, por probabilidad."""
    prob = df[reglas["cupo"]["columna_probabilidad"]].astype(float)
    if "monto_cuota" in df.columns:
        return prob * pd.to_numeric(df["monto_cuota"], errors="coerce").fillna(0)
    return prob
