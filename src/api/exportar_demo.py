"""Exporta un JSON de demostración, con datos sintéticos, para que la web funcione sin la API.

Uso:
    python -m src.api.exportar_demo

Solo usa datos sintéticos a propósito: web/public se publica junto con la web y no debe contener datos reales.
Los datos reales se cargan en la web a través de la API.
"""

from __future__ import annotations

import argparse
import copy
import json
from pathlib import Path

from src.motor_cobranza.configuracion import cargar_reglas
from src.motor_cobranza.datos_prueba import generar
from src.motor_cobranza.motor import gestionar_cartera, resumen_cartera

from .perfil import FuenteGpsDemo, construir_perfil
from .servidor import cartera_json

SALIDA = Path("web/public/demo.json")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--salida", type=Path, default=SALIDA)
    args = parser.parse_args()

    completa, origen = generar(n_contratos=200, semanas=(44, 45, 46)), "datos de demostración"
    entrada = completa[completa["semana_iso"] == completa["semana_iso"].max()]

    reglas = cargar_reglas()
    gestion = gestionar_cartera(entrada, reglas)
    datos = cartera_json(gestion, origen, "demo", reglas)

    simulaciones = {}
    for cupo in range(5, 55, 5):
        propuesta = copy.deepcopy(reglas)
        propuesta["cupo"]["fraccion_prioritaria"] = cupo / 100
        propuesta["cupo"]["fraccion_critica"] = min(reglas["cupo"]["fraccion_critica"], cupo / 100)
        simulaciones[str(cupo)] = resumen_cartera(gestionar_cartera(entrada, propuesta))
    datos["simulaciones_cupo"] = simulaciones

    gps = FuenteGpsDemo(completa)
    datos["perfiles"] = {
        a["codigo_unidad"]: construir_perfil(a["codigo_unidad"], completa, gestion, gps) for a in datos["alertas"]
    }

    args.salida.parent.mkdir(parents=True, exist_ok=True)
    args.salida.write_text(json.dumps(datos, ensure_ascii=False, default=str), encoding="utf-8")
    print(f"Exportado {args.salida} con {len(datos['alertas'])} alertas.")


if __name__ == "__main__":
    main()
