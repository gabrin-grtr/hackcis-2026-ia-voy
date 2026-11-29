"""Herramientas que el agente Compa puede usar sobre la cartera de gestión.

Las herramientas solo leen y recalculan: no envían mensajes ni modifican contratos.
Nunca devuelven ubicaciones ni rutas, solo motivos agregados (Ley 29733).
"""

from __future__ import annotations

import copy
from typing import Any

import pandas as pd

from src.motor_cobranza.motor import gestionar_cartera, resumen_cartera

CAMPOS_FICHA = [
    "orden_atencion", "codigo_cliente", "codigo_unidad", "num_cuota", "fecha_esperada",
    "probabilidad_atraso", "nivel_riesgo", "carril_cliente", "cuadrante", "estado_gestion", "gestion",
    "motivo_principal", "otros_motivos", "accion_recomendada", "canal", "responsable",
    "momento_contacto", "requiere_revision_humana", "medidas_preventivas", "mejor_dia_pago",
]


def _limpio(df: pd.DataFrame, campos: list[str]) -> list[dict[str, Any]]:
    presentes = [c for c in campos if c in df.columns]
    return df[presentes].astype(object).where(df[presentes].notna(), None).to_dict("records")


class CajaHerramientas:
    """Mantiene la entrada del Bloque 1, las reglas vigentes y la cartera calculada."""

    def __init__(self, entrada_bloque1: pd.DataFrame, reglas: dict[str, Any]):
        self.entrada = entrada_bloque1
        self.reglas = reglas
        self.gestion = gestionar_cartera(entrada_bloque1, reglas)

    # Herramientas de consulta -------------------------------------------------

    def resumen(self) -> dict[str, Any]:
        return resumen_cartera(self.gestion)

    def listar_alertas(self, limite: int = 10, estado: str | None = None,
                       nivel: str | None = None, carril: str | None = None) -> list[dict[str, Any]]:
        alertas = self.gestion[self.gestion["en_cupo_prioritario"]]
        if estado:
            alertas = alertas[alertas["estado_gestion"] == estado]
        if nivel:
            alertas = alertas[alertas["nivel_riesgo"].str.lower() == nivel.lower()]
        if carril:
            alertas = alertas[alertas["carril_cliente"].str.lower().str.startswith(carril.lower()[:4])]
        campos = CAMPOS_FICHA[:11] + ["motivo_principal", "momento_contacto"]
        return _limpio(alertas.head(max(1, min(int(limite), 50))), campos)

    def explicar_contrato(self, codigo: str, semana: int | None = None) -> dict[str, Any]:
        filas = self.gestion[(self.gestion["codigo_cliente"] == codigo) | (self.gestion["codigo_unidad"] == codigo)]
        if semana is not None and "semana_iso" in filas.columns:
            filas = filas[filas["semana_iso"] == int(semana)]
        if filas.empty:
            return {"error": f"No encontré el contrato {codigo}."}
        return _limpio(filas.head(1), CAMPOS_FICHA)[0]

    def redactar_mensaje(self, codigo: str, semana: int | None = None) -> dict[str, Any]:
        filas = self.gestion[(self.gestion["codigo_cliente"] == codigo) | (self.gestion["codigo_unidad"] == codigo)]
        if semana is not None and "semana_iso" in filas.columns:
            filas = filas[filas["semana_iso"] == int(semana)]
        if filas.empty:
            return {"error": f"No encontré el contrato {codigo}."}
        fila = filas.iloc[0]
        if not fila["mensaje_conductor"]:
            if fila["estado_gestion"] in ("OPERACION_NORMAL", "CUBIERTA_SIN_GESTION"):
                nota = "Este contrato no requiere contacto esta semana."
            else:
                nota = "Este caso no lleva mensaje automático: lo gestiona el supervisor."
            return {"codigo": codigo, "mensaje": "", "estado_gestion": fila["estado_gestion"], "nota": nota}
        return {
            "codigo": codigo,
            "mensaje_base": fila["mensaje_conductor"],
            "estado_gestion": fila["estado_gestion"],
            "nota": "Borrador para aprobación del analista. No se envía automáticamente.",
        }

    def proximos_vencimientos(self, dias: int = 1) -> dict[str, Any]:
        """Contratos en alerta cuya cuota vence en los próximos días, contando desde la fecha de referencia."""
        alertas = self.gestion[self.gestion["en_cupo_prioritario"]].copy()
        fechas = pd.to_datetime(alertas["fecha_esperada"], errors="coerce")
        if fechas.isna().all():
            return {"error": "La cartera no tiene fechas de vencimiento."}
        referencia = fechas.min() - pd.Timedelta(days=1)
        hasta = referencia + pd.Timedelta(days=max(1, int(dias)))
        elegidas = alertas[(fechas > referencia) & (fechas <= hasta)]
        return {
            "fecha_referencia": referencia.date().isoformat(),
            "nota": "La fecha de referencia es el día anterior al primer vencimiento de la cartera cargada.",
            "vencen_hasta": hasta.date().isoformat(),
            "contratos": _limpio(elegidas, CAMPOS_FICHA[:11] + ["motivo_principal", "momento_contacto"]),
        }

    def plan_prevencion(self) -> dict[str, Any]:
        """Medidas preventivas más frecuentes en la cola, con el hallazgo que las respalda."""
        catalogo = self.reglas["prevencion"]["medidas"]
        conteo = resumen_cartera(self.gestion)["por_medida"]
        return {
            "medidas": [
                {"medida": catalogo[c]["nombre"], "contratos": n, "que_hacer": catalogo[c]["texto"], "respaldo": catalogo[c]["hallazgo"]}
                for c, n in conteo.items()
            ],
            "nota": "Son hipótesis basadas en el análisis; se recomienda validarlas con un piloto antes de aplicarlas a toda la cartera.",
        }

    def motivos_frecuentes(self) -> dict[str, int]:
        alertas = self.gestion[self.gestion["en_cupo_prioritario"]]
        return alertas["motivo_principal"].value_counts().head(8).to_dict()

    # Herramienta de simulación de reglas --------------------------------------

    def simular_cambio_regla(self, seccion: str, parametro: str, valor: float) -> dict[str, Any]:
        """Recalcula la cartera con un parámetro distinto, sin cambiar las reglas vigentes."""
        if seccion not in ("cupo", "umbrales") or parametro not in self.reglas[seccion]:
            return {"error": f"No existe el parámetro {seccion}.{parametro}."}
        reglas_nuevas = copy.deepcopy(self.reglas)
        reglas_nuevas[seccion][parametro] = valor
        try:
            nueva = gestionar_cartera(self.entrada, reglas_nuevas)
        except ValueError as error:
            return {"error": str(error)}
        antes, despues = resumen_cartera(self.gestion), resumen_cartera(nueva)
        return {
            "parametro": f"{seccion}.{parametro}",
            "valor_actual": self.reglas[seccion][parametro],
            "valor_simulado": valor,
            "alertas_antes": antes["alertas_en_cupo"],
            "alertas_despues": despues["alertas_en_cupo"],
            "estados_antes": antes["por_estado"],
            "estados_despues": despues["por_estado"],
            "nota": "Simulación: las reglas vigentes no cambiaron.",
        }


# Definición de herramientas para el modelo de lenguaje -------------------------

DEFINICIONES = [
    {
        "name": "resumen",
        "description": "Resumen de la cartera de la semana: cuotas evaluadas, alertas en el cupo prioritario, casos críticos y distribución por estado y por cuadrante de capacidad y voluntad de pago.",
        "input_schema": {"type": "object", "properties": {}},
    },
    {
        "name": "listar_alertas",
        "description": "Lista priorizada de contratos en alerta, ya ordenada por prioridad de atención. Permite filtrar por estado de gestión, nivel de riesgo (Crítico o Alto) o carril (Al dia o Con mora previa).",
        "input_schema": {
            "type": "object",
            "properties": {
                "limite": {"type": "integer", "description": "Cuántos contratos devolver (máximo 50)."},
                "estado": {"type": "string", "description": "Estado de gestión, por ejemplo APOYO_PREVENTIVO."},
                "nivel": {"type": "string", "enum": ["Crítico", "Alto"]},
                "carril": {"type": "string", "enum": ["Al dia", "Con mora previa"]},
            },
        },
    },
    {
        "name": "explicar_contrato",
        "description": "Ficha completa de un contrato: probabilidad de atraso, cuadrante, motivos, acción recomendada, canal y mejor momento de contacto.",
        "input_schema": {
            "type": "object",
            "properties": {
                "codigo": {"type": "string", "description": "Código de cliente o de unidad."},
                "semana": {"type": "integer", "description": "Semana ISO, opcional."},
            },
            "required": ["codigo"],
        },
    },
    {
        "name": "redactar_mensaje",
        "description": "Borrador del mensaje de WhatsApp para el conductor según su estado de gestión. Nunca se envía: el analista lo aprueba.",
        "input_schema": {
            "type": "object",
            "properties": {
                "codigo": {"type": "string"},
                "semana": {"type": "integer"},
            },
            "required": ["codigo"],
        },
    },
    {
        "name": "proximos_vencimientos",
        "description": "Contratos en alerta cuya cuota vence en los próximos días (por ejemplo, dias=1 para 'mañana'), con su riesgo, motivo y momento de contacto. Usa como 'hoy' la fecha de referencia que devuelve.",
        "input_schema": {
            "type": "object",
            "properties": {"dias": {"type": "integer", "description": "Cuántos días hacia adelante revisar (1 = mañana)."}},
        },
    },
    {
        "name": "plan_prevencion",
        "description": "Medidas para evitar que los conductores lleguen a la mora (taller preventivo, día fijo de pago, cuota flexible, acompañamiento de inicio, reprogramar antes, días de alta demanda), con cuántos contratos aplican y el hallazgo que las respalda.",
        "input_schema": {"type": "object", "properties": {}},
    },
    {
        "name": "motivos_frecuentes",
        "description": "Motivos de alerta más frecuentes de la semana, para detectar patrones de la cartera.",
        "input_schema": {"type": "object", "properties": {}},
    },
    {
        "name": "simular_cambio_regla",
        "description": "Simula cómo cambiaría la cartera si se modifica una regla de negocio, por ejemplo el tamaño del cupo prioritario (cupo.fraccion_prioritaria) o un umbral (umbrales.bateria_dias_baja). No cambia las reglas vigentes.",
        "input_schema": {
            "type": "object",
            "properties": {
                "seccion": {"type": "string", "enum": ["cupo", "umbrales"]},
                "parametro": {"type": "string"},
                "valor": {"type": "number"},
            },
            "required": ["seccion", "parametro", "valor"],
        },
    },
]
