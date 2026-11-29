"""Configuración de entradas y artefactos para los modelos del Bloque 1."""

from __future__ import annotations

from pathlib import Path

MODELS_DIR = Path("models")
MAESTRO_PATH = Path("data/features/dataset_maestro_limpio.parquet")
RAW_1B_PATH = Path("data/features/eda_features_1b.parquet")
PAGOS_HIST_PATH = Path("data/processed/pagos_historia.parquet")

# 5 variables estrictamente de historial de pagos (modelo de referencia de la empresa)
COLS_5_PAGOS = [
    "leasing_demora_media_primer_pago_dias",
    "leasing_irregularidad_dias_pago",
    "leasing_tasa_incumplimiento_previo",
    "leasing_cuotas_fraccionadas_recientes",
    "leasing_numero_cuota_contrato",
]

# Vector compacto de 15 variables (57 % menos entradas que el maestro completo)
COLS_15_COMPACTAS = COLS_5_PAGOS + [
    "taxeo_predominio_madrugada_sobre_dia_28d",
    "taxeo_porcentaje_turno_manana_28d",
    "taxeo_impulso_kilometraje_vispera_cuota",
    "taxeo_aprovechamiento_feriados_28d",
    "ruta_diferencia_km_ultima_semana_vs_mes",
    "ruta_desviacion_ritmo_U",
    "ruta_cambio_zonas_ultima_semana",
    "ruta_tiempo_zona_lima_norte_28d",
    "mecanica_dias_bateria_baja_28d",
    "riesgo_mora_con_desaceleracion_vehiculo",
]

# Entradas para el especialista en contratos al día (sin tasa_incumplimiento=0 constante)
COLS_ESPECIALISTA_AL_DIA = [c for c in COLS_15_COMPACTAS if c != "leasing_tasa_incumplimiento_previo"]

RANDOM_SEED = 42
SEMANAS_TRAIN = {37, 38, 39, 40, 41}
SEMANAS_VAL = {42, 43}
