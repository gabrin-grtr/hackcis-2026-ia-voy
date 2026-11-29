"""Momento sugerido de contacto y mensaje para el conductor."""

from __future__ import annotations

from typing import Any, Mapping

import pandas as pd

from .diagnostico import turno_principal


def momento_contacto(fila: Mapping[str, Any], estado: str, reglas: Mapping[str, Any]) -> str:
    """Sugiere día y franja horaria fuera del turno principal de trabajo."""
    if estado in ("CUBIERTA_SIN_GESTION", "OPERACION_NORMAL"):
        return ""
    contacto = reglas["contacto"]
    franja = contacto["franja_por_turno"][turno_principal(fila)]
    fecha = pd.to_datetime(fila.get("fecha_esperada"), errors="coerce")
    if pd.isna(fecha):
        return f"Lo antes posible, {franja}"
    if estado in ("COBRANZA_ACTIVA_PRIORITARIA", "ESCALAMIENTO_EJECUCION", "ALERTA_TECNICA_O_EVASION"):
        dia = fecha - pd.Timedelta(days=contacto["dias_antes_del_vencimiento"] + 1)
    else:
        dia = fecha - pd.Timedelta(days=contacto["dias_antes_del_vencimiento"])
    minima = pd.to_datetime(contacto.get("fecha_minima_contacto"), errors="coerce")
    if not pd.isna(minima) and dia < minima:
        dia = minima
    return f"{dia.strftime('%d/%m')}, {franja}"


def mensaje_conductor(fila: Mapping[str, Any], estado: str, reglas: Mapping[str, Any]) -> str:
    """Mensaje sugerido para WhatsApp. Siempre requiere aprobación del analista antes de enviarse."""
    plantilla = reglas["mensajes_conductor"].get(estado, "")
    if not plantilla:
        return ""
    fecha = pd.to_datetime(fila.get("fecha_esperada"), errors="coerce")
    texto_fecha = fecha.strftime("%d/%m") if not pd.isna(fecha) else "próximo vencimiento"
    firma = fila.get("analista_asignado") or reglas.get("contacto", {}).get("firma_mensajes", "tu asesor de Millennium")
    return plantilla.format(fecha=texto_fecha, firma=firma)
