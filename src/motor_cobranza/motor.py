"""Orquesta el Bloque 2: de las probabilidades del Bloque 1 a la cartera de gestión de cobranzas."""

from __future__ import annotations

from typing import Any, Mapping

import pandas as pd

from .contacto import mensaje_conductor, momento_contacto
from .diagnostico import diagnosticar
from .maquina_estados import asignar_estado
from .priorizacion import marcar_cupo, puntaje_prioridad

COLUMNAS_IDENTIFICACION = ["codigo_cliente", "codigo_unidad", "num_cuota", "fecha_esperada", "semana_iso"]

COLUMNAS_SALIDA = COLUMNAS_IDENTIFICACION + [
    "probabilidad_atraso",
    "percentil_semanal",
    "nivel_riesgo",
    "en_cupo_prioritario",
    "carril_cliente",
    "capacidad_pago",
    "voluntad_pago",
    "cuadrante",
    "estado_gestion",
    "gestion",
    "motivo_principal",
    "otros_motivos",
    "accion_recomendada",
    "canal",
    "responsable",
    "momento_contacto",
    "requiere_revision_humana",
    "mensaje_conductor",
    "orden_atencion",
]


def _gestionar_fila(fila: Mapping[str, Any], reglas: Mapping[str, Any]) -> dict[str, Any]:
    diagnostico = diagnosticar(fila, reglas)
    estado = asignar_estado(
        fila, diagnostico, bool(fila["en_cupo_prioritario"]), bool(fila["es_critico"]), reglas
    )
    ficha = reglas["estados"][estado]
    textos = reglas["motivos"]
    motivos = diagnostico.motivos or (["riesgo_modelo"] if fila["en_cupo_prioritario"] else [])
    return {
        "capacidad_pago": diagnostico.capacidad,
        "voluntad_pago": diagnostico.voluntad,
        "cuadrante": diagnostico.cuadrante,
        "estado_gestion": estado,
        "gestion": ficha.get("nombre", estado),
        "motivo_principal": textos[motivos[0]] if motivos else "",
        "otros_motivos": " | ".join(textos[m] for m in motivos[1:3]),
        "codigos_motivo": ",".join(motivos),
        "accion_recomendada": ficha["accion"],
        "canal": ficha["canal"],
        "responsable": ficha["responsable"],
        "requiere_revision_humana": ficha["revision_humana"],
        "momento_contacto": momento_contacto(fila, estado, reglas),
        "mensaje_conductor": mensaje_conductor(fila, estado, reglas),
    }


def gestionar_cartera(df_bloque1: pd.DataFrame, reglas: Mapping[str, Any]) -> pd.DataFrame:
    """Recibe la salida del Bloque 1 y devuelve una fila de gestión por cuota."""
    base = marcar_cupo(df_bloque1, reglas)
    gestion = pd.DataFrame(
        [_gestionar_fila(fila, reglas) for fila in base.to_dict("records")], index=base.index
    )
    resultado = pd.concat([base, gestion], axis=1)
    resultado["probabilidad_atraso"] = resultado[reglas["cupo"]["columna_probabilidad"]].round(4)
    resultado["percentil_semanal"] = resultado["percentil_semanal"].round(1)

    resultado["_prioridad"] = puntaje_prioridad(resultado, reglas)
    resultado = resultado.sort_values(
        ["en_cupo_prioritario", "_prioridad"], ascending=[False, False]
    ).reset_index(drop=True)
    orden = pd.Series(range(1, len(resultado) + 1), dtype="Int64")
    resultado["orden_atencion"] = orden.where(resultado["en_cupo_prioritario"].to_numpy(), pd.NA)

    columnas = [c for c in COLUMNAS_SALIDA if c in resultado.columns] + ["codigos_motivo"]
    return resultado[columnas]


def resumen_cartera(gestion: pd.DataFrame) -> dict[str, Any]:
    """Cifras agregadas para el panel y para el agente."""
    alertas = gestion[gestion["en_cupo_prioritario"]]
    return {
        "cuotas_evaluadas": int(len(gestion)),
        "alertas_en_cupo": int(len(alertas)),
        "criticas": int((alertas["nivel_riesgo"] == "Crítico").sum()),
        "por_estado": alertas["estado_gestion"].value_counts().to_dict(),
        "por_gestion": alertas["gestion"].value_counts().to_dict(),
        "por_cuadrante": alertas["cuadrante"].value_counts().to_dict(),
        "requieren_revision_humana": int(alertas["requiere_revision_humana"].sum()),
    }
