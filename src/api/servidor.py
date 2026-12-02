"""API del Bloque 2 para la web de Compa.

Uso:
    uvicorn src.api.servidor:app --reload --port 8010

Variables de entorno opcionales:
    BLOQUE1_SALIDA   ruta al CSV o Parquet del Bloque 1 (sin ella se usan datos de demostración)
    BLOQUE1_SEMANAS  semanas a mostrar separadas por coma, por ejemplo 45,46
"""

from __future__ import annotations

import copy
import io
import os
from pathlib import Path
from typing import Any

import pandas as pd
from dotenv import load_dotenv
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from src.agente_compa.agente import AgenteCompa
from src.api.entregable import (
    cargar_tabla_entregable,
    cargar_tabla_entregable_cuotas,
    cargar_tabla_prevencion_cuotas,
    csv_entregable,
    csv_entregable_cuotas,
    hallazgos_y_mejoras_leasing,
    resumen_entregable,
    resumen_entregable_cuotas,
    resumen_prevencion_cuotas,
)
from src.api.perfil import FuenteGps, FuenteGpsDemo, construir_perfil
from src.api.seguimiento import ESTADOS, Seguimiento
from src.api.voz import sintetizar_voz
from src.agente_compa.herramientas import CajaHerramientas
from src.motor_cobranza.configuracion import cargar_reglas
from src.motor_cobranza.datos_prueba import generar
from src.motor_cobranza.motor import gestionar_cartera, resumen_cartera

load_dotenv()

app = FastAPI(title="Compa API", version="1.0")
_cors_origins = [
    o.strip()
    for o in os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
    if o.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _leer_entrada() -> tuple[pd.DataFrame, pd.DataFrame, str, Path | None]:
    """Devuelve la entrada filtrada por semanas, la entrada completa, el origen y la carpeta de los datos."""
    ruta = os.getenv("BLOQUE1_SALIDA")
    if ruta and Path(ruta).exists():
        completa = pd.read_parquet(ruta) if ruta.endswith(".parquet") else pd.read_csv(ruta)
        origen, carpeta = Path(ruta).name, Path(ruta).parent
    else:
        completa, origen, carpeta = generar(n_contratos=200, semanas=(44, 45, 46)), "datos de demostración", None
    df = completa
    semanas = os.getenv("BLOQUE1_SEMANAS")
    if semanas and "semana_iso" in df.columns:
        df = df[df["semana_iso"].isin([int(s) for s in semanas.split(",")])]
    elif carpeta is None and "semana_iso" in df.columns:
        df = df[df["semana_iso"] == df["semana_iso"].max()]
    return df, completa, origen, carpeta


class Estado:
    def __init__(self) -> None:
        self.reglas = cargar_reglas()
        entrada, self.completa, self.origen, carpeta = _leer_entrada()
        demo = carpeta is None
        self.gps = FuenteGpsDemo(self.completa) if demo else FuenteGps(carpeta)
        ruta = os.getenv("COMPA_SEGUIMIENTO") or ("data/outputs/seguimiento_demo.json" if demo else "data/outputs/seguimiento.json")
        self.seguimiento = Seguimiento(Path(ruta))
        self.cargar(entrada)

    def cargar(self, entrada: pd.DataFrame) -> None:
        self.entrada = entrada
        self.caja = CajaHerramientas(entrada, self.reglas)
        self.agente = AgenteCompa(self.caja, permitir_ia=self.ia_permitida)

    @property
    def ia_permitida(self) -> bool:
        """Con datos reales, la IA externa solo se usa si el equipo lo autoriza explícitamente en .env."""
        if self.origen == "datos de demostración":
            return True
        return os.getenv("COMPA_IA_CON_DATOS_REALES", "no").strip().lower() in ("si", "sí", "true", "1")


estado = Estado()


def _registros(df: pd.DataFrame) -> list[dict[str, Any]]:
    limpio = df.astype(object).where(df.notna(), None)
    return limpio.to_dict("records")


def cartera_json(gestion: pd.DataFrame, origen: str, modo: str, reglas: dict[str, Any], seguimiento: dict | None = None) -> dict[str, Any]:
    alertas = gestion[gestion["en_cupo_prioritario"]]
    return {
        "seguimiento": seguimiento or {},
        "origen": origen,
        "modo_agente": modo,
        "ia_bloqueada_por_datos_reales": modo == "local" and origen != "datos de demostración" and bool(os.getenv("ANTHROPIC_API_KEY") or os.getenv("GEMINI_API_KEY")),
        "cupo": reglas["cupo"]["fraccion_prioritaria"],
        "resumen": resumen_cartera(gestion),
        "alertas": _registros(alertas),
        "prevencion": {c: {"nombre": m["nombre"], "hallazgo": m["hallazgo"]} for c, m in reglas["prevencion"]["medidas"].items()},
    }


@app.get("/api/cartera")
def cartera() -> dict[str, Any]:
    return cartera_json(estado.caja.gestion, estado.origen, estado.agente.modo, estado.reglas, estado.seguimiento.casos)


@app.post("/api/cargar")
async def cargar(archivo: UploadFile = File(...)) -> dict[str, Any]:
    contenido = await archivo.read()
    try:
        if archivo.filename.endswith(".parquet"):
            df = pd.read_parquet(io.BytesIO(contenido))
        else:
            df = pd.read_csv(io.BytesIO(contenido))
        estado.completa = df
        estado.origen = archivo.filename
        estado.cargar(df)
    except (ValueError, KeyError) as error:
        raise HTTPException(status_code=400, detail=f"No se pudo leer el archivo: {error}") from error
    return cartera()


class Pregunta(BaseModel):
    texto: str = Field(min_length=1, max_length=1000)


@app.post("/api/chat")
def chat(pregunta: Pregunta) -> dict[str, str]:
    return {"respuesta": estado.agente.preguntar(pregunta.texto), "modo": estado.agente.modo}


class Simulacion(BaseModel):
    cupo: float = Field(ge=0.05, le=0.5)
    critico: float = Field(ge=0.05, le=0.3)
    bateria_dias: int = Field(ge=1, le=10)
    aplicar: bool = False


@app.post("/api/simular")
def simular(sim: Simulacion) -> dict[str, Any]:
    propuesta = copy.deepcopy(estado.reglas)
    propuesta["cupo"]["fraccion_prioritaria"] = sim.cupo
    propuesta["cupo"]["fraccion_critica"] = min(sim.critico, sim.cupo)
    propuesta["umbrales"]["bateria_dias_baja"] = sim.bateria_dias
    actual = resumen_cartera(estado.caja.gestion)
    nueva = gestionar_cartera(estado.entrada, propuesta)
    if sim.aplicar:
        estado.reglas = propuesta
        estado.cargar(estado.entrada)
    return {"actual": actual, "simulado": resumen_cartera(nueva), "aplicado": sim.aplicar}


@app.get("/api/perfil/{unidad}")
def perfil(unidad: str) -> dict[str, Any]:
    datos = construir_perfil(unidad, estado.completa, estado.caja.gestion, estado.gps)
    if datos is None:
        raise HTTPException(status_code=404, detail=f"No hay datos de la unidad {unidad}.")
    return datos


class CambioSeguimiento(BaseModel):
    clave: str = Field(min_length=1, max_length=120)
    estado: str
    nota: str = Field(default="", max_length=300)


@app.post("/api/seguimiento")
def registrar_seguimiento(cambio: CambioSeguimiento) -> dict[str, Any]:
    if cambio.estado not in ESTADOS:
        raise HTTPException(status_code=400, detail=f"Estado no válido. Usa uno de: {', '.join(ESTADOS)}.")
    estado.seguimiento.registrar(cambio.clave, cambio.estado, cambio.nota)
    return estado.seguimiento.casos


@app.delete("/api/seguimiento")
def reiniciar_seguimiento() -> dict[str, Any]:
    estado.seguimiento.reiniciar()
    return {}


class SolicitudVoz(BaseModel):
    texto: str = Field(min_length=1, max_length=1000)


@app.post("/api/voz")
async def generar_voz(solicitud: SolicitudVoz) -> Response:
    # La voz neural envía el texto a un servicio externo: con datos reales solo se usa si el
    # equipo lo habilita (misma regla que la IA). Sin ella, el celular usa la voz del navegador.
    if not estado.ia_permitida and os.getenv("COMPA_VOZ_CON_DATOS_REALES", "no").lower() != "si":
        raise HTTPException(status_code=503, detail="Voz neural desactivada con datos reales.")
    audio = await sintetizar_voz(solicitud.texto)
    if audio is None:
        raise HTTPException(status_code=503, detail="Síntesis neural no disponible sin conexión.")
    return Response(content=audio, media_type="audio/mpeg")


@app.get("/api/entregable")
def obtener_entregable() -> dict[str, Any]:
    df, origen = cargar_tabla_entregable(estado.entrada)
    return resumen_entregable(df, origen, estado.completa)


@app.get("/api/entregable/csv")
def descargar_entregable_csv() -> Response:
    df, _ = cargar_tabla_entregable(estado.entrada)
    fecha = str(df["fecha_corte"].iloc[0]) if not df.empty else "2026-11-01"
    return Response(
        content=csv_entregable(df),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="entregable_millennium_{fecha}.csv"'},
    )


@app.get("/api/entregable-cuotas")
def obtener_entregable_cuotas() -> dict[str, Any]:
    df, origen = cargar_tabla_entregable_cuotas()
    return resumen_entregable_cuotas(df, origen)


@app.get("/api/entregable-cuotas/csv")
def descargar_entregable_cuotas_csv() -> Response:
    df, _ = cargar_tabla_entregable_cuotas()
    return Response(
        content=csv_entregable_cuotas(df),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="predicciones_cuota.csv"'},
    )


@app.get("/api/prevencion-cuotas")
def obtener_prevencion_cuotas() -> dict[str, Any]:
    df, origen = cargar_tabla_prevencion_cuotas()
    return resumen_prevencion_cuotas(df, origen)


@app.get("/api/hallazgos")
def obtener_hallazgos() -> dict[str, Any]:
    return hallazgos_y_mejoras_leasing()


_DIST_WEB = Path(__file__).resolve().parents[2] / "web/dist"
if _DIST_WEB.exists():
    app.mount("/", StaticFiles(directory=_DIST_WEB, html=True), name="web")
