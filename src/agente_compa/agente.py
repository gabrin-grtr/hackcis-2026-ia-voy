"""Agente Compa: asistente del analista de cobranzas.

Con ANTHROPIC_API_KEY en el entorno conversa con un modelo de lenguaje que decide qué herramientas usar.
Sin clave funciona en modo local con comandos simples, para que el demo nunca dependa de internet.
"""

from __future__ import annotations

import json
import os
import re
from typing import Any

from .herramientas import DEFINICIONES, CajaHerramientas

MODELO_DEFECTO = "claude-sonnet-5-5"
MAX_PASOS = 8

INSTRUCCIONES = """Eres Compa, el asistente del equipo de cobranzas de Millennium, una financiera que da leasing de motos y taxis a conductores.
Tu trabajo es ayudar al analista a decidir a quién contactar, por qué, cómo y cuándo, usando las herramientas disponibles.

Reglas:
- Responde en español, con vocabulario de cobranzas y leasing, claro y sin rodeos.
- Basa cada cifra en lo que devuelven las herramientas; no inventes datos.
- Explica el porqué de cada alerta con los motivos de negocio, nunca con nombres de variables técnicas.
- Distingue a quien no puede pagar (bajó su actividad o su vehículo falla) de quien no prioriza el pago.
- A los clientes que venían al día no se les aplica cobranza agresiva.
- Los mensajes para conductores son borradores: el analista los aprueba antes de enviarlos. Si los ajustas, usa un trato simple y amable.
- No muestres ubicaciones ni rutas de los conductores.
- Ninguna sanción ni medida contractual se aplica sin revisión humana."""


class AgenteCompa:
    def __init__(self, caja: CajaHerramientas, modelo: str | None = None):
        self.caja = caja
        self.modelo = modelo or os.getenv("COMPA_MODELO", MODELO_DEFECTO)
        self.historial: list[dict[str, Any]] = []
        self._cliente = None
        if os.getenv("ANTHROPIC_API_KEY"):
            import anthropic

            self._cliente = anthropic.Anthropic()

    @property
    def modo(self) -> str:
        return "IA" if self._cliente else "local"

    def ejecutar_herramienta(self, nombre: str, argumentos: dict[str, Any]) -> Any:
        funcion = getattr(self.caja, nombre, None)
        if funcion is None or nombre.startswith("_"):
            return {"error": f"Herramienta desconocida: {nombre}"}
        try:
            return funcion(**argumentos)
        except TypeError as error:
            return {"error": f"Argumentos inválidos para {nombre}: {error}"}

    def preguntar(self, texto: str) -> str:
        if self._cliente is None:
            return self._responder_local(texto)
        return self._responder_con_modelo(texto)

    # Modo con modelo de lenguaje ----------------------------------------------

    def _responder_con_modelo(self, texto: str) -> str:
        self.historial.append({"role": "user", "content": texto})
        for _ in range(MAX_PASOS):
            respuesta = self._cliente.messages.create(
                model=self.modelo,
                max_tokens=1500,
                system=INSTRUCCIONES,
                tools=DEFINICIONES,
                messages=self.historial,
            )
            self.historial.append({"role": "assistant", "content": respuesta.content})
            usos = [bloque for bloque in respuesta.content if bloque.type == "tool_use"]
            if not usos:
                return "".join(b.text for b in respuesta.content if b.type == "text").strip()
            resultados = [
                {
                    "type": "tool_result",
                    "tool_use_id": uso.id,
                    "content": json.dumps(self.ejecutar_herramienta(uso.name, uso.input), ensure_ascii=False, default=str),
                }
                for uso in usos
            ]
            self.historial.append({"role": "user", "content": resultados})
        return "No pude terminar el análisis en los pasos permitidos. Intenta con una pregunta más concreta."

    # Modo local sin conexión ---------------------------------------------------

    def _responder_local(self, texto: str) -> str:
        consulta = texto.lower()
        codigo = re.search(r"\b(cli|uni)[a-z0-9_-]*\d+\b", texto, re.IGNORECASE)
        numero = re.search(r"(\d+(?:[.,]\d+)?)\s*%?", consulta)

        if codigo and "mensaje" in consulta:
            return _formatear(self.caja.redactar_mensaje(codigo.group(0).upper()))
        if codigo:
            return _formatear(self.caja.explicar_contrato(codigo.group(0).upper()))
        if "cupo" in consulta and numero:
            valor = float(numero.group(1).replace(",", "."))
            valor = valor / 100 if valor > 1 else valor
            return _formatear(self.caja.simular_cambio_regla("cupo", "fraccion_prioritaria", valor))
        if "motivo" in consulta:
            return _formatear(self.caja.motivos_frecuentes())
        if any(p in consulta for p in ("lista", "prioridad", "contactar", "hoy", "alerta", "primero", "llamo")):
            carril = "Al dia" if "al d" in consulta else None
            return _formatear(self.caja.listar_alertas(limite=10, carril=carril))
        if "resumen" in consulta or "cartera" in consulta:
            return _formatear(self.caja.resumen())
        return (
            "Modo local (sin conexión a IA). Puedo ayudarte con:\n"
            "- «resumen»: cómo está la cartera\n"
            "- «lista de hoy» o «lista al día»: contratos a contactar\n"
            "- «explica CLI0001»: ficha de un contrato\n"
            "- «mensaje CLI0001»: borrador de WhatsApp\n"
            "- «motivos»: motivos más frecuentes\n"
            "- «simula cupo 25%»: efecto de cambiar el cupo prioritario"
        )


def _formatear(datos: Any) -> str:
    if isinstance(datos, list):
        return "\n".join(
            f"{d.get('orden_atencion') or '-'}. **{d.get('codigo_unidad')}** ({d.get('nivel_riesgo')}): "
            f"{d.get('gestion')}. {d.get('motivo_principal')}"
            for d in datos
        ) or "No hay contratos con esos filtros."
    return json.dumps(datos, indent=2, ensure_ascii=False, default=str)
