"""Consolida las señales validadas en jerga unificada de negocio y genera el diccionario."""

from __future__ import annotations

import sys
from pathlib import Path
import pandas as pd

ROOT = Path(__file__).resolve().parents[2]
sys.path.append(str(ROOT))

from src.pipeline_ia.catalogo_senales import MAPA_SENALES_VALIDADAS, META_COLUMNAS

EDA_BASE_PATH = ROOT / "data/features/eda_features.parquet"
EDA_1B_PATH = ROOT / "data/features/eda_features_1b.parquet"
MAESTRO_OUT_PATH = ROOT / "data/features/dataset_maestro_limpio.parquet"
DICCIONARIO_OUT_PATH = ROOT / "analisis-data/DICCIONARIO_SENALES_NEGOCIO.md"


def consolidar() -> None:
    """Une las tablas validadas, renombra con el catálogo maestro y documenta."""
    df_base = pd.read_parquet(EDA_BASE_PATH)
    df_1b = pd.read_parquet(EDA_1B_PATH)

    llaves = ["codigo_cliente", "num_cuota", "fecha_esperada"]
    cols_extra_1b = [c for c in df_1b.columns if c not in df_base.columns]
    df_unido = df_base.merge(df_1b[llaves + cols_extra_1b], on=llaves, how="inner")

    cols_seleccionadas = list(META_COLUMNAS)
    rename_map: dict[str, str] = {}
    for orig, (nuevo, _, _) in MAPA_SENALES_VALIDADAS.items():
        if orig in df_unido.columns:
            cols_seleccionadas.append(orig)
            rename_map[orig] = nuevo

    df_maestro = df_unido[cols_seleccionadas].rename(columns=rename_map)
    if "macrozona_dom_28d" in df_unido.columns:
        df_maestro["ruta_macrozona_dominante_28d"] = df_unido["macrozona_dom_28d"]

    MAESTRO_OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    df_maestro.to_parquet(MAESTRO_OUT_PATH, index=False)

    # Generar diccionario interpretativo en Markdown
    lineas = [
        "# Catálogo maestro e interpretación de señales (Fase 1 consolidada)",
        "",
        f"Dataset consolidado: `{MAESTRO_OUT_PATH}` (`{df_maestro.shape[0]}` filas × `{df_maestro.shape[1]}` columnas).",
        "",
        "## 1. Interpretación por dominio de negocio",
        "* **Leasing**: la demora en el primer abono, su irregularidad semanal y las cuotas fraccionadas marcan el riesgo financiero base.",
        "* **Taxeo**: operar en turnos de madrugada eleva el riesgo de atraso, mientras que los turnos de mañana y tarde, el aprovechamiento de feriados y sostener el kilometraje en la víspera de la cuota protegen la liquidez.",
        "* **Automovilidad y rutas**: la caída de kilómetros frente al hábito de 28 días, el cambio brusco de zonas y la concentración en Lima Norte o Callao/Oeste anticipan deterioro operativo.",
        "* **Mecánica**: las caídas de batería por debajo de `10.5 V` y el desgaste nocturno por cada `100 km` reflejan posibles fallas eléctricas, desconexiones o sobreexigencia de la unidad.",
        "",
        "## 2. Diccionario de variables unificadas",
        "| Variable de negocio | Dominio | Variable técnica origen | Interpretación operativa |",
        "|:---|:---|:---|:---|",
    ]
    for orig, (nuevo, dom, desc) in MAPA_SENALES_VALIDADAS.items():
        if orig in rename_map:
            lineas.append(f"| `{nuevo}` | {dom} | `{orig}` | {desc} |")
    if "ruta_macrozona_dominante_28d" in df_maestro.columns:
        lineas.append(
            "| `ruta_macrozona_dominante_28d` | Automovilidad y rutas | `macrozona_dom_28d` | Macro-zona principal donde operó el vehículo en las últimas 4 semanas. |"
        )

    DICCIONARIO_OUT_PATH.write_text("\n".join(lineas), encoding="utf-8")
    print(f"Dataset maestro guardado: {MAESTRO_OUT_PATH} {df_maestro.shape}")
    print(f"Diccionario guardado: {DICCIONARIO_OUT_PATH}")


if __name__ == "__main__":
    consolidar()
