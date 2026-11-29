"""Configuración para la batería ampliada de hipótesis (Fase 1B)."""

from __future__ import annotations

from pathlib import Path

GPS_RAW_DIR = Path("data/raw/gps")
PAGOS_HISTORIA_PATH = Path("data/processed/pagos_historia.parquet")
GPS_AVANZADO_PATH = Path("data/processed/gps_diario_avanzado.parquet")
FEATURES_1B_PATH = Path("data/features/eda_features_1b.parquet")
REPORTE_1B_PATH = Path("analisis-data/REPORTE_HIPOTESIS_1B.md")

START_DATE = "2026-09-01"
END_DATE = "2026-11-01"
MIN_SEMANA_GPS_OBJETIVO = 37

# Fechas clave agrupadas en Lima (sep-oct 2026)
FECHAS_FERIADOS_EVENTOS = {
    "2026-10-08", "2026-10-09", "2026-10-10", "2026-10-11",  # Combate de Angamos + fin largo
    "2026-10-31",  # Canción Criolla / Halloween
}

# Criterios formales de aceptabilidad estadística (con corrección FDR)
ALPHA_FDR = 0.05
MIN_ABS_SPEARMAN = 0.06
MIN_IV = 0.02
MIN_KS = 0.08
MIN_MI = 0.005
MIN_MUESTRA = 300
RANDOM_SEED = 42
