"""Carga de las reglas de cobranza parametrizadas fuera del código."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

RUTA_REGLAS_DEFECTO = Path(__file__).with_name("reglas_cobranza.json")


def cargar_reglas(ruta: str | Path | None = None) -> dict[str, Any]:
    """Lee el archivo de reglas. Si no se indica ruta, usa el archivo del módulo."""
    ruta_final = Path(ruta) if ruta else RUTA_REGLAS_DEFECTO
    with ruta_final.open(encoding="utf-8") as archivo:
        reglas = json.load(archivo)
    _validar(reglas)
    return reglas


def _validar(reglas: dict[str, Any]) -> None:
    for seccion in ("cupo", "umbrales", "contacto", "estados", "motivos", "mensajes_conductor", "prevencion"):
        if seccion not in reglas:
            raise ValueError(f"Falta la sección «{seccion}» en las reglas de cobranza.")
    fraccion = reglas["cupo"]["fraccion_prioritaria"]
    if not 0 < fraccion <= 1:
        raise ValueError("La fracción del cupo prioritario debe estar entre 0 y 1.")
    if reglas["cupo"]["fraccion_critica"] > fraccion:
        raise ValueError("La fracción crítica no puede superar al cupo prioritario.")
    if not 0 <= reglas["cupo"].get("fraccion_carril_preventivo", 0) <= 0.5:
        raise ValueError("El carril preventivo debe estar entre 0 y 0.5.")
