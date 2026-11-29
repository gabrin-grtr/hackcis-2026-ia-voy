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
from pydantic import BaseModel, Field

from src.agente_compa.agente import AgenteCompa
from src.agente_compa.herramientas import CajaHerramientas
from src.motor_cobranza.configuracion import cargar_reglas
from src.motor_cobranza.datos_prueba import generar
from src.motor_cobranza.motor import gestionar_cartera, resumen_cartera

load_dotenv()

app = FastAPI(title="Compa API", version="1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def _leer_entrada() -> tuple[pd.DataFrame, str]:
    ruta = os.getenv("BLOQUE1_SALIDA")
    if ruta and Path(ruta).exists():
        df = pd.read_parquet(ruta) if ruta.endswith(".parquet") else pd.read_csv(ruta)
        origen = Path(ruta).name
    else:
        df, origen = generar(), "datos de demostración"
    semanas = os.getenv("BLOQUE1_SEMANAS")
    if semanas and "semana_iso" in df.columns:
        df = df[df["semana_iso"].isin([int(s) for s in semanas.split(",")])]
    return df, origen


class Estado:
    def __init__(self) -> None:
        self.reglas = cargar_reglas()
        entrada, self.origen = _leer_entrada()
        self.cargar(entrada)

    def cargar(self, entrada: pd.DataFrame) -> None:
        self.entrada = entrada
        self.caja = CajaHerramientas(entrada, self.reglas)
        self.agente = AgenteCompa(self.caja)


estado = Estado()


def _registros(df: pd.DataFrame) -> list[dict[str, Any]]:
    limpio = df.astype(object).where(df.notna(), None)
    return limpio.to_dict("records")


def cartera_json(gestion: pd.DataFrame, origen: str, modo: str, reglas: dict[str, Any]) -> dict[str, Any]:
    alertas = gestion[gestion["en_cupo_prioritario"]]
    return {
        "origen": origen,
        "modo_agente": modo,
        "cupo": reglas["cupo"]["fraccion_prioritaria"],
        "resumen": resumen_cartera(gestion),
        "alertas": _registros(alertas),
        "prevencion": {c: {"nombre": m["nombre"], "hallazgo": m["hallazgo"]} for c, m in reglas["prevencion"]["medidas"].items()},
    }


@app.get("/api/cartera")
def cartera() -> dict[str, Any]:
    return cartera_json(estado.caja.gestion, estado.origen, estado.agente.modo, estado.reglas)


@app.post("/api/cargar")
async def cargar(archivo: UploadFile = File(...)) -> dict[str, Any]:
    contenido = await archivo.read()
    try:
        if archivo.filename.endswith(".parquet"):
            df = pd.read_parquet(io.BytesIO(contenido))
        else:
            df = pd.read_csv(io.BytesIO(contenido))
        estado.cargar(df)
    except (ValueError, KeyError) as error:
        raise HTTPException(status_code=400, detail=f"No se pudo leer el archivo: {error}") from error
    estado.origen = archivo.filename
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
