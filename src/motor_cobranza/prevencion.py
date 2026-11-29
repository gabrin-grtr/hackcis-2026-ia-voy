"""Medidas preventivas para que el conductor no llegue a la mora.

A diferencia del estado de gestión, que dice qué hacer esta semana, las medidas preventivas
atacan la causa del riesgo. Cada una sale de un hallazgo del análisis del Bloque 1 y debe
validarse con un piloto antes de adoptarse en toda la cartera.
"""

from __future__ import annotations

from typing import Any, Mapping

from .diagnostico import valor

DIAS = [
    ("lun", "lunes"), ("mar", "martes"), ("mie", "miércoles"), ("jue", "jueves"),
    ("vie", "viernes"), ("sab", "sábado"), ("dom", "domingo"),
]


def mejor_dia_de_pago(fila: Mapping[str, Any]) -> str:
    """Sugiere como día fijo de pago el día siguiente al que más trabaja, cuando ya cobró."""
    kilometros = {nombre: valor(fila, f"h4_km_{corto}_28d") for corto, nombre in DIAS}
    disponibles = {d: km for d, km in kilometros.items() if km is not None}
    if not disponibles or max(disponibles.values()) <= 0:
        return ""
    nombres = [nombre for _, nombre in DIAS]
    mejor = max(disponibles, key=disponibles.get)
    return nombres[(nombres.index(mejor) + 1) % 7]


def medidas_preventivas(fila: Mapping[str, Any], codigos_motivo: list[str], reglas: Mapping[str, Any]) -> list[str]:
    """Devuelve los códigos de las medidas que aplican a la cuota, en orden de prioridad."""
    u = reglas["prevencion"]["umbrales"]
    medidas: list[str] = []

    if "bateria_baja" in codigos_motivo:
        medidas.append("taller_preventivo")

    cuota = valor(fila, "leasing_numero_cuota_contrato")
    if cuota is not None and cuota <= u["cuotas_contrato_nuevo"]:
        medidas.append("acompanamiento_inicio")

    irregularidad = valor(fila, "leasing_irregularidad_dias_pago")
    demora = valor(fila, "leasing_demora_media_primer_pago_dias")
    if (irregularidad is not None and irregularidad > u["irregularidad_pago_dias"]) or (
        demora is not None and demora > u["demora_primer_pago_dias"]
    ):
        medidas.append("dia_fijo_pago")

    if "ingresos_irregulares" in codigos_motivo or (
        "actividad_caida" in codigos_motivo and "vispera_caida" in codigos_motivo
    ):
        medidas.append("cuota_flexible")

    if "actividad_caida" in codigos_motivo or "vispera_caida" in codigos_motivo:
        medidas.append("reprogramar_antes")

    feriados = valor(fila, "taxeo_aprovechamiento_feriados_28d")
    if feriados is not None and feriados < u["aprovechamiento_feriados_bajo"]:
        medidas.append("dias_alta_demanda")

    return medidas


def describir(medidas: list[str], fila: Mapping[str, Any], reglas: Mapping[str, Any]) -> list[str]:
    textos = reglas["prevencion"]["medidas"]
    dia = mejor_dia_de_pago(fila)
    salida = []
    for codigo in medidas:
        texto = textos[codigo]["texto"]
        if codigo == "dia_fijo_pago" and dia:
            texto += f" Sugerencia: el {dia}, el día después de su mejor jornada."
        salida.append(texto)
    return salida
