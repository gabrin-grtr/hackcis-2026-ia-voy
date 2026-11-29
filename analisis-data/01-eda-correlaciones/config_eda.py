"""Configuración central del pipeline exploratorio (Fase 1).

Alineado exclusivamente con los datos reales del Material de apoyo y las reglas
definidas en reglas-desarrollo/02_RESTRICCIONES_TECNICAS_Y_DATOS.md.
"""

from __future__ import annotations

from pathlib import Path
import pandas as pd

# Rutas de entrada y salida
PROCESSED_DIR = Path("data/processed")
FEATURES_DIR = Path("data/features")
PAGOS_HISTORIA_PATH = PROCESSED_DIR / "pagos_historia.parquet"
GPS_DIARIO_PATH = PROCESSED_DIR / "gps_diario.parquet"
EDA_FEATURES_PATH = FEATURES_DIR / "eda_features.parquet"

GRAFICOS_DIR = Path("analisis-data/01-eda-correlaciones/graficos")
REPORTE_EDA_PATH = Path("analisis-data/REPORTE_EDA.md")

# Fechas de corte reales
FECHA_CORTE_GLOBAL = pd.Timestamp("2026-11-01")
MIN_SEMANA_GPS_OBJETIVO = 37  # Semana 36 se excluye como target GPS por falta de ventana previa

# Reglas físicas y umbrales de limpieza GPS
VELOCIDAD_MAX_FISICA_KMH = 180.0
KM_DIA_MAX_FISICO = 800.0
HORAS_MOTOR_MAX_DIA = 24.0
UMBRAL_COBERTURA_MINIMA_VENTANA = 0.50  # Mínimo 50 % de días descargados con señal en ventana

# Ventanas históricas permitidas (< fecha_esperada)
VENTANAS_DIAS = (3, 7, 14, 28)

# Criterios formales de aceptabilidad estadística (Etapa 5)
ALPHA_FDR = 0.05
MIN_IV_ACEPTABLE = 0.02
MIN_KS_ACEPTABLE = 0.08
MIN_MI_ACEPTABLE = 0.005
MIN_DCOR_ACEPTABLE = 0.06
MIN_MUESTRA_VALIDA = 300
RANDOM_SEED = 42
