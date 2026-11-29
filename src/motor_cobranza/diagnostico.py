"""Traduce las señales del Bloque 1 en motivos de negocio y en un diagnóstico de capacidad y voluntad de pago.

Todas las columnas son opcionales: si una señal no existe o viene vacía, simplemente no se evalúa.
Nunca se usan ubicaciones exactas ni rutas, solo indicadores agregados (Ley 29733).
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field
from typing import Any, Mapping


def valor(fila: Mapping[str, Any], columna: str) -> float | None:
    """Devuelve el valor numérico de una columna o None si falta o no es un número válido."""
    dato = fila.get(columna)
    if dato is None:
        return None
    try:
        numero = float(dato)
    except (TypeError, ValueError):
        return None
    return None if math.isnan(numero) else numero


@dataclass
class Diagnostico:
    motivos: list[str] = field(default_factory=list)
    alerta_tecnica: bool = False
    capacidad_baja: bool = False
    voluntad_baja: bool = False
    esfuerzo_vispera: bool = False
    acuerdo_fraccionado: bool = False
    impaga_previa: bool = False
    atrasos_recientes: float = 0.0

    @property
    def capacidad(self) -> str:
        return "Baja" if self.capacidad_baja else "Normal"

    @property
    def voluntad(self) -> str:
        return "Baja" if self.voluntad_baja else "Normal"

    @property
    def cuadrante(self) -> str:
        if self.capacidad_baja and self.voluntad_baja:
            return "Crisis: no puede y ya venía fallando"
        if self.capacidad_baja:
            return "Le está costando: quiere pagar pero bajó su actividad"
        if self.voluntad_baja:
            return "No prioriza el pago: trabaja normal pero se atrasa"
        return "Riesgo leve: trabaja y paga con normalidad"


def _senales_tecnicas(fila: Mapping[str, Any], u: Mapping[str, float], d: Diagnostico) -> None:
    dias_bateria = valor(fila, "mecanica_dias_bateria_baja_28d")
    voltaje = valor(fila, "mecanica_voltaje_min_bateria_principal_28d")
    # Un voltaje de 0 no es una batería mala: es un equipo que no reporta lecturas.
    if voltaje is not None and voltaje == 0:
        d.motivos.append("equipo_sin_lectura")
        d.alerta_tecnica = True
    elif (dias_bateria is not None and dias_bateria >= u["bateria_dias_baja"]) or (
        voltaje is not None and 0 < voltaje < u["bateria_voltaje_minimo"]
    ):
        d.motivos.append("bateria_baja")
        d.capacidad_baja = True

    firma = valor(fila, "h14_firma_evasion_7d")
    sin_gnss = valor(fila, "h14_sin_gnss_frac_7d")
    # Señales desactivadas (umbral null) si no mostraron relación con el atraso en los datos reales.
    umbral_firma, umbral_gnss = u.get("evasion_firma_minima"), u.get("sin_gnss_fraccion_alta")
    if (umbral_firma is not None and firma is not None and firma > umbral_firma) or (
        umbral_gnss is not None and sin_gnss is not None and sin_gnss >= umbral_gnss and "bateria_baja" in d.motivos
    ):
        d.motivos.append("evasion_senal")
        d.alerta_tecnica = True


def _senales_actividad(fila: Mapping[str, Any], u: Mapping[str, float], d: Diagnostico) -> None:
    z_km = valor(fila, "z_unidad_km_7d")
    z_viajes = valor(fila, "z_unidad_viajes_7d")
    ritmo = valor(fila, "ruta_ritmo_km_semanal_frente_a_mes")
    caida_z = any(z is not None and z <= u["z_actividad_caida"] for z in (z_km, z_viajes))
    if caida_z or (ritmo is not None and ritmo < u["ritmo_km_bajo"]):
        d.motivos.append("actividad_caida")
        d.capacidad_baja = True
    elif ritmo is not None and ritmo > u["ritmo_km_sobreesfuerzo"]:
        d.motivos.append("sobreesfuerzo")

    vispera = valor(fila, "taxeo_impulso_kilometraje_vispera_cuota")
    if vispera is not None and vispera < u["vispera_caida"]:
        d.motivos.append("vispera_caida")
        d.capacidad_baja = True
    elif vispera is not None and vispera > u["vispera_esfuerzo"]:
        d.motivos.append("esfuerzo_vispera")
        d.esfuerzo_vispera = True

    desviacion = valor(fila, "ruta_variabilidad_diaria_km_28d")
    acumulado = valor(fila, "ruta_kilometraje_acumulado_28d")
    if u.get("variabilidad_km_alta") is not None and desviacion is not None and acumulado and acumulado > 0:
        coeficiente = desviacion / (acumulado / 28.0)
        if coeficiente > u["variabilidad_km_alta"]:
            d.motivos.append("ingresos_irregulares")

    madrugada = valor(fila, "taxeo_predominio_madrugada_sobre_dia_28d")
    if madrugada is not None and madrugada > u["madrugada_predominante"]:
        d.motivos.append("madrugada")

    zonas = valor(fila, "ruta_cambio_zonas_ultima_semana")
    if zonas is not None and zonas > u["cambio_zonas_alto"]:
        d.motivos.append("cambio_zonas")


def _senales_pago(fila: Mapping[str, Any], u: Mapping[str, float], d: Diagnostico) -> None:
    impaga = valor(fila, "impaga_al_momento_prev")
    if impaga is not None and impaga >= 1:
        d.motivos.append("impaga_previa")
        d.impaga_previa = True
        d.voluntad_baja = True

    atrasos = valor(fila, "leasing_atrasos_ultimas_2_cuotas") or 0.0
    d.atrasos_recientes = atrasos
    if atrasos >= 1:
        d.motivos.append("atrasos_recientes")
        d.voluntad_baja = True

    demora = valor(fila, "leasing_demora_media_primer_pago_dias")
    if demora is not None and demora > u["demora_primer_pago_alta"]:
        d.motivos.append("demora_habitual")
        d.voluntad_baja = True

    incumplimiento = valor(fila, "leasing_tasa_incumplimiento_previo")
    if incumplimiento is not None and incumplimiento > u["incumplimiento_previo_minimo"]:
        d.voluntad_baja = True

    fraccionadas = valor(fila, "leasing_cuotas_fraccionadas_recientes")
    if fraccionadas is not None and fraccionadas >= u["fraccionadas_recientes_minimo"]:
        d.motivos.append("acuerdo_fraccionado")
        d.acuerdo_fraccionado = True


# Orden en que se presentan los motivos: primero lo que explica la causa, luego el contexto.
PRIORIDAD_MOTIVOS = [
    "equipo_sin_lectura", "evasion_senal", "bateria_baja", "impaga_previa", "actividad_caida", "vispera_caida",
    "atrasos_recientes", "acuerdo_fraccionado", "demora_habitual", "ingresos_irregulares",
    "sobreesfuerzo", "esfuerzo_vispera", "cambio_zonas", "madrugada",
]


def diagnosticar(fila: Mapping[str, Any], reglas: Mapping[str, Any]) -> Diagnostico:
    """Evalúa todas las señales disponibles de una cuota y devuelve su diagnóstico."""
    umbrales = reglas["umbrales"]
    diagnostico = Diagnostico()
    _senales_tecnicas(fila, umbrales, diagnostico)
    _senales_actividad(fila, umbrales, diagnostico)
    _senales_pago(fila, umbrales, diagnostico)
    diagnostico.motivos.sort(key=PRIORIDAD_MOTIVOS.index)
    return diagnostico


def turno_principal(fila: Mapping[str, Any]) -> str:
    """Identifica el turno donde más opera la unidad para elegir el momento de contacto."""
    turnos = {
        "manana": valor(fila, "taxeo_porcentaje_turno_manana_28d"),
        "tarde": valor(fila, "taxeo_porcentaje_turno_tarde_28d"),
        "madrugada": valor(fila, "taxeo_porcentaje_manejo_madrugada_28d"),
    }
    disponibles = {k: v for k, v in turnos.items() if v is not None}
    if not disponibles:
        return "sin_patron"
    return max(disponibles, key=disponibles.get)
