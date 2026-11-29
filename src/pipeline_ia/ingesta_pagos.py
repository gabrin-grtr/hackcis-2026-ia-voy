"""Limpieza, tipado y filtrado de la tabla de cuotas y pagos de Millennium.

Genera:
    - data/processed/pagos_historia.parquet (cuotas hasta el 1 nov 2026)
    - data/processed/pagos_evaluacion.parquet (cuotas del 2 al 15 nov 2026)
"""

from __future__ import annotations

from pathlib import Path

import pandas as pd

RAW_EXCEL = Path("data/raw/millennium-cuotas-y-pagos-1nov.xlsx")
PROCESSED_DIR = Path("data/processed")
FECHA_CORTE = pd.Timestamp("2026-11-01")

RENAME_MAP = {
    "Código de cliente": "codigo_cliente",
    "Código de unidad (API)": "codigo_unidad",
    "N° de cuota": "num_cuota",
    "Fecha esperada de pago": "fecha_esperada",
    "N° de pagos": "num_pagos",
    "Fecha del primer pago": "fecha_primer_pago",
    "Fecha en que se completó": "fecha_completado",
    "Días hasta el primer pago": "dias_hasta_primer_pago",
    "Días de atraso (hasta completar)": "dias_atraso",
    "Comentario": "comentario",
}


def limpiar_pagos(excel_path: Path = RAW_EXCEL) -> tuple[pd.DataFrame, pd.DataFrame]:
    """Carga, limpia y separa historia vs evaluación respetando el corte del 1 nov 2026."""
    df = pd.read_excel(excel_path, sheet_name="Cuotas y pagos")
    df = df.rename(columns=RENAME_MAP)

    df["codigo_cliente"] = df["codigo_cliente"].astype(str).str.strip()
    df["codigo_unidad"] = df["codigo_unidad"].astype(str).str.strip().str.upper()
    df["num_cuota"] = pd.to_numeric(df["num_cuota"], errors="coerce").astype("Int64")
    df["num_pagos"] = pd.to_numeric(df["num_pagos"], errors="coerce").astype("Int64")

    df["fecha_esperada"] = pd.to_datetime(df["fecha_esperada"], errors="coerce")
    df["fecha_primer_pago"] = pd.to_datetime(df["fecha_primer_pago"], errors="coerce")
    df["fecha_completado"] = pd.to_datetime(df["fecha_completado"], errors="coerce")

    df["dias_hasta_primer_pago"] = pd.to_numeric(df["dias_hasta_primer_pago"], errors="coerce")
    df["dias_atraso"] = pd.to_numeric(df["dias_atraso"], errors="coerce")
    df["comentario"] = df["comentario"].where(df["comentario"].notna(), None)

    # Banderas de negocio según hoja Definiciones
    df["es_refinanciada"] = df["comentario"].eq("Refinanciada")
    df["es_fraccionada"] = df["comentario"].fillna("").str.startswith("Fraccionada")
    df["cuota_completada"] = df["fecha_completado"].notna()

    # Días transcurridos desde vencimiento hasta la fecha de corte (1 nov)
    dias_al_corte = (FECHA_CORTE - df["fecha_esperada"]).dt.days
    df["dias_atraso_efectivo_corte"] = df["dias_atraso"].where(
        df["cuota_completada"],
        dias_al_corte.where(~df["es_refinanciada"] & (dias_al_corte > 0), 0),
    )
    df["atraso_7d_o_mas"] = (
        (~df["es_refinanciada"]) & (df["dias_atraso_efectivo_corte"] >= 7)
    ).astype(int)
    # Regla de censura derecha: al corte del 1 nov, cuotas con vencimiento > 25 oct aún no cumplen 7 días
    df["target_observable"] = df["fecha_esperada"] <= (FECHA_CORTE - pd.Timedelta(days=7))

    df["semana_iso"] = df["fecha_esperada"].dt.isocalendar().week.astype(int)

    historia = df[df["fecha_esperada"] <= FECHA_CORTE].copy()
    evaluacion = df[df["fecha_esperada"] > FECHA_CORTE].copy()

    return historia, evaluacion


def main() -> None:
    PROCESSED_DIR.mkdir(parents=True, exist_ok=True)
    historia, evaluacion = limpiar_pagos()

    hist_path = PROCESSED_DIR / "pagos_historia.parquet"
    eval_path = PROCESSED_DIR / "pagos_evaluacion.parquet"

    historia.to_parquet(hist_path, index=False)
    evaluacion.to_parquet(eval_path, index=False)

    obs = historia[historia["target_observable"]]
    print("=== RESUMEN INGESTA CUOTAS Y PAGOS (MATERIAL DE APOYO) ===")
    print(f"1. Historia (<= {FECHA_CORTE.date()}): {historia.shape[0]} filas | Semanas ISO {sorted(historia['semana_iso'].unique().tolist())}")
    print(f"   - Observables para target (sem 36-43): {obs.shape[0]} filas | Atraso >=7d: {obs['atraso_7d_o_mas'].sum()} ({obs['atraso_7d_o_mas'].mean():.1%})")
    print(f"   - Semana 44 (censurada para target): {(~historia['target_observable']).sum()} filas")
    print(f"2. Evaluación (> {FECHA_CORTE.date()}): {evaluacion.shape[0]} filas | Semanas ISO {sorted(evaluacion['semana_iso'].unique().tolist())} | Clientes: {evaluacion['codigo_cliente'].nunique()}")
    print(f"\nGuardados en {PROCESSED_DIR}/")


if __name__ == "__main__":
    main()
