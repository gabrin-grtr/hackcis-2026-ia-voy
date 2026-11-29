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
- Ninguna sanción ni medida contractual se aplica sin revisión humana.
- Cuando pregunten cómo evitar la mora, usa plan_prevencion y presenta las medidas como hipótesis a validar con un piloto."""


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
        try:
            return self._responder_con_modelo(texto)
        except Exception as error:  # clave inválida, sin internet o límite de uso
            self.historial = []
            aviso = f"(No pude conectarme a la IA: {type(error).__name__}. Respondo en modo local.)"
            return f"{aviso}\n\n{self._responder_local(texto)}"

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
            return _texto_mensaje(self.caja.redactar_mensaje(codigo.group(0).upper()))
        if codigo:
            return _texto_ficha(self.caja.explicar_contrato(codigo.group(0).upper()))
        if "cupo" in consulta and numero:
            valor = float(numero.group(1).replace(",", "."))
            valor = valor / 100 if valor > 1 else valor
            return _texto_simulacion(self.caja.simular_cambio_regla("cupo", "fraccion_prioritaria", valor))
        if any(p in consulta for p in ("preven", "evit", "caig", "no entren")):
            return _texto_prevencion(self.caja.plan_prevencion())
        if "motivo" in consulta:
            return _texto_motivos(self.caja.motivos_frecuentes())
        if any(p in consulta for p in ("lista", "prioridad", "contactar", "hoy", "alerta", "primero", "llamo")):
            carril = "Al dia" if "al d" in consulta else None
            return _formatear(self.caja.listar_alertas(limite=5, carril=carril))
        if "resumen" in consulta or "cartera" in consulta:
            return _texto_resumen(self.caja.resumen())
        return (
            "Estoy en modo local, así que entiendo preguntas simples. Prueba con:\n"
            "- «resumen de la cartera»\n"
            "- «¿a quién llamo primero hoy?» o «lista al día»\n"
            "- «explica UNI0084» o «mensaje UNI0084»\n"
            "- «¿qué motivos se repiten más?»\n"
            "- «¿cómo evitamos que caigan en mora?»\n"
            "- «simula cupo 25%»"
        )


def _texto_resumen(r: dict[str, Any]) -> str:
    gestiones = r.get("por_gestion", {})
    detalle = "\n".join(f"- {n}: {c}" for n, c in gestiones.items())
    return (
        f"Esta semana hay {r['alertas_en_cupo']} contratos para gestionar de {r['cuotas_evaluadas']} cuotas evaluadas. "
        f"{r['criticas']} están en nivel crítico y {r['requieren_revision_humana']} necesitan revisión humana antes de actuar.\n\n"
        f"Así se reparten:\n{detalle}"
    )


def _texto_motivos(motivos: dict[str, int]) -> str:
    if not motivos:
        return "No hay alertas esta semana."
    lineas = "\n".join(f"- {c} casos: {m}" for m, c in motivos.items())
    return f"Estos son los motivos que más se repiten en la cola:\n{lineas}"


def _texto_prevencion(plan: dict[str, Any]) -> str:
    if not plan["medidas"]:
        return "Esta semana no hay medidas preventivas sugeridas."
    lineas = "\n".join(f"- {m['medida']} ({m['contratos']} contratos): {m['que_hacer']}" for m in plan["medidas"])
    return f"Para que no lleguen a la mora, te propongo:\n{lineas}\n\n{plan['nota']}"


def _texto_ficha(f: dict[str, Any]) -> str:
    if "error" in f:
        return f["error"]
    prob = round((f.get("probabilidad_atraso") or 0) * 100)
    partes = [
        f"{f['codigo_unidad']} tiene {prob} % de probabilidad de atrasarse 7 días o más ({f['nivel_riesgo']}).",
        f"Diagnóstico: {f['cuadrante']}.",
        f"Motivo principal: {f['motivo_principal']}" if f.get("motivo_principal") else "",
        f"Qué hacer: {f['accion_recomendada']}",
        f"Cuándo: {f['momento_contacto']}" if f.get("momento_contacto") else "",
        f"Para prevenir: {f['medidas_preventivas'].split(' | ')[0]}" if f.get("medidas_preventivas") else "",
    ]
    return "\n".join(p for p in partes if p)


def _texto_mensaje(m: dict[str, Any]) -> str:
    if "error" in m:
        return m["error"]
    if not m.get("mensaje_base"):
        return m.get("nota", "Este caso no lleva mensaje.")
    return f"Este es el borrador para {m['codigo']}:\n\n«{m['mensaje_base']}»\n\nRevísalo y apruébalo antes de enviarlo."


def _texto_simulacion(r: dict[str, Any]) -> str:
    if "error" in r:
        return r["error"]
    return (
        f"Si el cupo pasa de {round(r['valor_actual'] * 100)} % a {round(r['valor_simulado'] * 100)} %, "
        f"la cola pasaría de {r['alertas_antes']} a {r['alertas_despues']} contratos. "
        "Es solo una simulación: las reglas vigentes no cambiaron."
    )


def _formatear(datos: Any) -> str:
    if isinstance(datos, list):
        encabezado = "Te sugiero contactar en este orden:\n"
        return encabezado + "\n".join(
            f"{d.get('orden_atencion') or '-'}. **{d.get('codigo_unidad')}** ({d.get('nivel_riesgo')}): "
            f"{d.get('gestion')}. {d.get('motivo_principal')}"
            for d in datos
        ) or "No hay contratos con esos filtros."
    return json.dumps(datos, indent=2, ensure_ascii=False, default=str)
