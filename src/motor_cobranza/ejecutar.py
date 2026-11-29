"""Ejecuta el motor de cobranza sobre la salida del Bloque 1.

Uso:
    python -m src.motor_cobranza.ejecutar --entrada data/processed/bloque1_salidas_completas.csv
    python -m src.motor_cobranza.ejecutar --demo          # con datos sintéticos
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

import pandas as pd

from .configuracion import cargar_reglas
from .datos_prueba import generar
from .motor import gestionar_cartera, resumen_cartera

SALIDA_DEFECTO = Path("data/processed/bloque2_gestion_cobranza.csv")


def _leer(ruta: Path) -> pd.DataFrame:
    return pd.read_parquet(ruta) if ruta.suffix == ".parquet" else pd.read_csv(ruta)


def main() -> None:
    parser = argparse.ArgumentParser(description="Motor de gestión de cobranzas (Bloque 2).")
    parser.add_argument("--entrada", type=Path, help="Salida del Bloque 1 en CSV o Parquet.")
    parser.add_argument("--salida", type=Path, default=SALIDA_DEFECTO)
    parser.add_argument("--reglas", type=Path, help="Archivo de reglas alternativo.")
    parser.add_argument("--semanas", type=int, nargs="*", help="Filtrar semanas ISO (por ejemplo 45 46).")
    parser.add_argument("--demo", action="store_true", help="Usar datos sintéticos.")
    args = parser.parse_args()

    if not args.demo and not args.entrada:
        parser.error("Indica --entrada o usa --demo.")

    entrada = generar() if args.demo else _leer(args.entrada)
    if args.semanas:
        entrada = entrada[entrada["semana_iso"].isin(args.semanas)]

    gestion = gestionar_cartera(entrada, cargar_reglas(args.reglas))
    args.salida.parent.mkdir(parents=True, exist_ok=True)
    gestion.to_csv(args.salida, index=False, encoding="utf-8-sig")

    print(f"Gestión exportada en {args.salida} ({len(gestion)} cuotas).")
    print(json.dumps(resumen_cartera(gestion), indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
