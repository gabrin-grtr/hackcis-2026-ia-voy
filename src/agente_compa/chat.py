"""Conversación con Compa desde la terminal.

Uso:
    python -m src.agente_compa.chat --entrada data/processed/bloque1_salidas_completas.csv --semanas 45 46
    python -m src.agente_compa.chat --demo
"""

from __future__ import annotations

import argparse
from pathlib import Path

import pandas as pd
from dotenv import load_dotenv

from src.motor_cobranza.configuracion import cargar_reglas
from src.motor_cobranza.datos_prueba import generar

from .agente import AgenteCompa
from .herramientas import CajaHerramientas


def main() -> None:
    load_dotenv()
    parser = argparse.ArgumentParser(description="Conversa con Compa, el asistente de cobranzas.")
    parser.add_argument("--entrada", type=Path)
    parser.add_argument("--semanas", type=int, nargs="*")
    parser.add_argument("--demo", action="store_true")
    args = parser.parse_args()
    if not args.demo and not args.entrada:
        parser.error("Indica --entrada o usa --demo.")

    if args.demo:
        entrada = generar()
    elif args.entrada.suffix == ".parquet":
        entrada = pd.read_parquet(args.entrada)
    else:
        entrada = pd.read_csv(args.entrada)
    if args.semanas:
        entrada = entrada[entrada["semana_iso"].isin(args.semanas)]

    agente = AgenteCompa(CajaHerramientas(entrada, cargar_reglas()))
    print(f"Compa listo (modo {agente.modo}). Escribe «salir» para terminar.\n")
    while True:
        try:
            texto = input("Analista> ").strip()
        except (EOFError, KeyboardInterrupt):
            break
        if texto.lower() in ("salir", "exit", "q"):
            break
        if texto:
            print(f"\nCompa> {agente.preguntar(texto)}\n")


if __name__ == "__main__":
    main()
