"""Máquina de estados del Bloque 2.

Sigue el flujo referencial del documento 06: compuertas de exclusión, filtro técnico,
bifurcación por grupo de contrato y escalamiento con revisión humana.
"""

from __future__ import annotations

from typing import Any, Mapping

from .diagnostico import Diagnostico, valor


def _compuerta_exclusion(fila: Mapping[str, Any]) -> str | None:
    cubierta = valor(fila, "cuota_completada")
    if cubierta is not None and cubierta >= 1:
        return "CUBIERTA_SIN_GESTION"
    comentario = str(fila.get("comentario_cuota") or "").strip().lower()
    if comentario.startswith("refinanci"):
        return "REFINANCIADA_EN_SEGUIMIENTO"
    return None


def asignar_estado(
    fila: Mapping[str, Any],
    diagnostico: Diagnostico,
    en_cupo: bool,
    es_critico: bool,
    reglas: Mapping[str, Any],
) -> str:
    """Devuelve el estado de gestión de una cuota."""
    excluido = _compuerta_exclusion(fila)
    if excluido:
        return excluido

    if not en_cupo:
        return "OPERACION_NORMAL"

    if diagnostico.alerta_tecnica:
        return "ALERTA_TECNICA_O_EVASION"

    if diagnostico.acuerdo_fraccionado:
        return "SEGUIMIENTO_ACUERDO_FRACCIONADO"

    al_dia = str(fila.get("carril_cliente", "")).lower().startswith("al d") and not diagnostico.impaga_previa
    if al_dia:
        # Nunca falló: no se usa cobranza agresiva.
        if diagnostico.capacidad_baja and not diagnostico.esfuerzo_vispera:
            return "APOYO_PREVENTIVO"
        return "PREVENCION_TEMPRANA"

    umbral_escalamiento = reglas["umbrales"]["atrasos_recientes_escalamiento"]
    if es_critico and diagnostico.impaga_previa and diagnostico.atrasos_recientes >= umbral_escalamiento:
        return "ESCALAMIENTO_EJECUCION"

    if diagnostico.capacidad_baja:
        return "VERIFICACION_OPERATIVA_TALLER"
    return "COBRANZA_ACTIVA_PRIORITARIA"
