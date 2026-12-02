"""Agente Compa: asistente del analista de cobranzas.

Conversa con un modelo de lenguaje que decide qué herramientas usar. Funciona con Claude (ANTHROPIC_API_KEY)
o con Gemini (GEMINI_API_KEY); COMPA_PROVEEDOR elige cuál si hay ambas claves.
Sin clave funciona en modo local con comandos simples, para que el demo nunca dependa de internet.
"""

from __future__ import annotations

import json
import os
import re
import time
from typing import Any

from .herramientas import DEFINICIONES, CajaHerramientas

MODELO_DEFECTO = "claude-sonnet-5-5"
MODELO_GEMINI_DEFECTO = "gemini-3.8-flash"
MAX_PASOS = 8

INSTRUCCIONES = """Eres Compa, el copiloto de cobranza preventiva del equipo de Millennium (leasing de taxis en Lizzo y motos en Lima Bikes).
Tu trabajo es ayudar al analista a decidir a quién contactar, por qué, cómo y cuándo, y responder con precisión sobre los resultados y reglas del proyecto.

Contexto del negocio y resultados auditados (Millennium · datos reales):
- Restricción operativa: cobranzas solo puede contactar al 20 % prioritario de la flota por semana.
- Problema: mirar únicamente pagos atrasados deja un punto ciego; 9.28 % de clientes sin mora previa caen en su primer atraso sin alerta financiera previa, y 85.34 % de las cuotas ya fraccionadas tardíamente acumulan 7 o más días de atraso.
- Impacto de Compa frente a priorizar solo por historial de pagos (validación sobre 994 cuotas y 232 atrasos reales):
  * Captura en el Top 20 %: 71.1 % frente a 67.2 % (+9 contratos rescatados por quincena con el mismo equipo).
  * Efectividad por llamada: 82.9 % frente a 78.4 %.
  * Falsas alarmas: 20.9 % menos llamadas en falso (baja de 43 a 34 por quincena).
  * Detección en clientes sin mora previa: 67.6 % frente a 50.0 % (+35.3 % de mejora).
  * Estabilidad reciente: 89.0 % frente a 83.0 % en la semana más reciente.
- Hallazgos operativos clave:
  * Días 1 a 3 de atraso: 98.3 % regulariza por cuenta propia; evitar llamadas innecesarias.
  * Punto de quiebre: días 4 a 6. Acordar un fraccionamiento antes del día 7 reduce la reincidencia en la cuota siguiente de 55 % a 3 %.
  * Batería bajo 10.5 V: sube el atraso grave de 18.2 % a 27.4 %; se deriva a taller aliado antes de presionar con cobranza.
  * Caída mayor a 20 km diarios frente al hábito propio: sube el atraso de 17.9 % a 31.6 %.
  * Turno de madrugada frecuente: duplica el atraso (24.4 % frente a 12.2 %).
  * Baja actividad en feriados o vísperas: 30.7 % frente a 21.2 %.
  * Señales descartadas por falsas alarmas: frenadas diurnas, cortes aislados de GPS y días sueltos entre semana.
- Fidelización Lizzo+: niveles Go, Top y Vip integrados para proteger puntualidad y metas diarias.

Reglas:
- Responde en español, con vocabulario de cobranzas y leasing, claro y sin rodeos.
- Basa cada cifra de cartera en lo que devuelven las herramientas y cada cifra del estudio en el contexto anterior; no inventes datos.
- Explica el porqué de cada alerta con motivos de negocio, nunca con nombres de variables técnicas.
- Distingue siempre entre taxistas al día y taxistas con mora previa: a quienes venían al día no se les aplica cobranza agresiva.
- Los mensajes para conductores son borradores: el analista los aprueba antes de enviarlos.
- No muestres ubicaciones ni rutas de los conductores.
- Ninguna sanción ni medida contractual se aplica sin revisión humana.
- Cuando pregunten cómo evitar la mora, usa plan_prevencion y presenta las medidas como hipótesis a validar."""


class AgenteCompa:
    def __init__(self, caja: CajaHerramientas, modelo: str | None = None, permitir_ia: bool = True):
        self.caja = caja
        self.historial: list[Any] = []
        self._cliente = None
        self.proveedor = None
        self.modelo = modelo or os.getenv("COMPA_MODELO", MODELO_DEFECTO)
        if not permitir_ia:
            return
        self.proveedor = _elegir_proveedor()
        if self.proveedor == "anthropic":
            import anthropic

            self._cliente = anthropic.Anthropic()
        elif self.proveedor == "gemini":
            from google import genai
            from google.genai import types

            self.modelo = modelo or os.getenv("GEMINI_MODELO", MODELO_GEMINI_DEFECTO)
            # La versión v1beta es la que usa Google AI Studio en sus ejemplos y donde están los modelos "latest".
            version = os.getenv("GEMINI_API_VERSION", "v1beta")
            self._cliente = genai.Client(api_key=os.getenv("GEMINI_API_KEY"), http_options=types.HttpOptions(api_version=version))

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
            if self.proveedor == "gemini":
                return self._responder_con_gemini(texto)
            return self._responder_con_modelo(texto)
        except Exception as error:  # clave inválida, sin internet o límite de uso
            self.historial = []
            detalle = " ".join(str(error).split())[:300]
            aviso = f"(No pude conectarme a la IA: {type(error).__name__}: {detalle}. Respondo en modo local.)"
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

    # Modo con Gemini ------------------------------------------------------------

    def _responder_con_gemini(self, texto: str) -> str:
        from google.genai import types

        configuracion = types.GenerateContentConfig(
            system_instruction=INSTRUCCIONES,
            tools=[types.Tool(function_declarations=[
                {"name": d["name"], "description": d["description"], "parameters": d["input_schema"]}
                if d["input_schema"].get("properties") else {"name": d["name"], "description": d["description"]}
                for d in DEFINICIONES
            ])],
            automatic_function_calling=types.AutomaticFunctionCallingConfig(disable=True),
        )
        self.historial.append(types.Content(role="user", parts=[types.Part(text=texto)]))
        for _ in range(MAX_PASOS):
            respuesta = self._generar_gemini(configuracion)
            llamadas = respuesta.function_calls or []
            if not llamadas:
                final = (respuesta.text or "").strip()
                self.historial.append(types.Content(role="model", parts=[types.Part(text=final)]))
                return final or "No obtuve respuesta del modelo."
            self.historial.append(respuesta.candidates[0].content)
            partes = []
            for llamada in llamadas:
                resultado = self.ejecutar_herramienta(llamada.name, dict(llamada.args or {}))
                partes.append(types.Part(function_response=types.FunctionResponse(
                    name=llamada.name,
                    id=llamada.id,
                    response={"resultado": json.loads(json.dumps(resultado, ensure_ascii=False, default=str))},
                )))
            self.historial.append(types.Content(role="user", parts=partes))
        return "No pude terminar el análisis en los pasos permitidos. Intenta con una pregunta más concreta."

    def _generar_gemini(self, configuracion: Any) -> Any:
        """Llama a Gemini reintentando si el modelo está saturado y pasando al modelo de respaldo si sigue así."""
        respaldo = os.getenv("GEMINI_MODELO_RESPALDO", "gemini-flash-lite-latest").strip()
        modelos = [self.modelo] + ([respaldo] if respaldo and respaldo != self.modelo else [])
        ultimo_error: Exception | None = None
        for modelo in modelos:
            for espera in (0, 1.5, 3):
                time.sleep(espera)
                try:
                    return self._cliente.models.generate_content(model=modelo, contents=self.historial, config=configuracion)
                except Exception as error:
                    codigo = getattr(error, "code", None)
                    if codigo not in (429, 500, 503):
                        raise
                    ultimo_error = error
        raise ultimo_error  # type: ignore[misc]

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
        if any(p in consulta for p in ("venc", "mañana", "manana", "pasado")):
            dias = 2 if "pasado" in consulta else 7 if "semana" in consulta else 1
            return _texto_vencimientos(self.caja.proximos_vencimientos(dias))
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
            "- «¿quiénes vencen mañana?»\n"
            "- «explica UNI0084» o «mensaje UNI0084»\n"
            "- «¿qué motivos se repiten más?»\n"
            "- «¿cómo evitamos que caigan en mora?»\n"
            "- «simula cupo 25%»"
        )


def _elegir_proveedor() -> str | None:
    """Usa COMPA_PROVEEDOR si está definido; si no, la primera clave disponible."""
    elegido = os.getenv("COMPA_PROVEEDOR", "").strip().lower()
    claves = {"anthropic": os.getenv("ANTHROPIC_API_KEY"), "gemini": os.getenv("GEMINI_API_KEY")}
    if elegido in claves:
        return elegido if claves[elegido] else None
    return next((p for p, clave in claves.items() if clave), None)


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


def _texto_vencimientos(r: dict[str, Any]) -> str:
    if "error" in r:
        return r["error"]
    if not r["contratos"]:
        return f"No hay contratos en alerta que venzan hasta el {r['vencen_hasta']}."
    lineas = "\n".join(
        f"- **{c['codigo_unidad']}** ({c['nivel_riesgo']}, {round((c['probabilidad_atraso'] or 0) * 100)} %): {c['gestion']}. {c['motivo_principal']}"
        for c in r["contratos"]
    )
    return f"Vencen hasta el {r['vencen_hasta']} ({len(r['contratos'])} contratos en alerta):\n{lineas}"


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
