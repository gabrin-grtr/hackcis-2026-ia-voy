"""Catálogo maestro de señales con terminología de mecánica, taxeo, rutas y leasing.

Centraliza los nombres unificados y su interpretación de negocio para mantener
consistencia entre análisis, entrenamiento, motor de cobranzas y visualización.
"""

from __future__ import annotations

META_COLUMNAS = [
    "codigo_cliente",
    "codigo_unidad",
    "num_cuota",
    "fecha_esperada",
    "semana_iso",
    "target_observable",
    "atraso_7d_o_mas",
]

# Mapa: nombre_tecnico_origen -> (nombre_negocio_unificado, dominio, interpretacion)
MAPA_SENALES_VALIDADAS: dict[str, tuple[str, str, str]] = {
    # === LEASING Y PAGOS ===
    "fin_dias_primer_pago_media": (
        "leasing_demora_media_primer_pago_dias",
        "Leasing",
        "Promedio histórico de días que tarda el conductor en hacer su primer abono respecto al vencimiento.",
    ),
    "fin_dias_primer_pago_std": (
        "leasing_irregularidad_dias_pago",
        "Leasing",
        "Variabilidad en los días de pago; mide qué tan impredecible es el cumplimiento semanal.",
    ),
    "fin_tasa_atraso_prev": (
        "leasing_tasa_incumplimiento_previo",
        "Leasing",
        "Proporción de cuotas pasadas que superaron 7 o más días de atraso.",
    ),
    "fin_atrasos_ult2": (
        "leasing_atrasos_ultimas_2_cuotas",
        "Leasing",
        "Cantidad de atrasos graves acumulados en las dos cuotas inmediatamente anteriores.",
    ),
    "fin_racha_fraccionada_2w": (
        "leasing_cuotas_fraccionadas_recientes",
        "Leasing",
        "Número de cuotas recientes bajo acuerdo de pago fraccionado.",
    ),
    "fin_antiguedad_cuota": (
        "leasing_numero_cuota_contrato",
        "Leasing",
        "Antigüedad del contrato medida por el número de cuota semanal en curso.",
    ),
    "fin_cuotas_previas": (
        "leasing_semanas_historial",
        "Leasing",
        "Cantidad de semanas previas observadas dentro del periodo analizado.",
    ),
    # === TAXEO Y TURNOS ===
    "h1_ratio_madrugada_vs_dia_28d": (
        "taxeo_predominio_madrugada_sobre_dia_28d",
        "Taxeo",
        "Cuántas veces más opera de madrugada frente al horario diurno (mañana y tarde); valores altos reflejan desplazamiento nocturno.",
    ),
    "h1_share_madrugada_28d": (
        "taxeo_porcentaje_manejo_madrugada_28d",
        "Taxeo",
        "Porcentaje de la actividad registrada entre las 22:00 y las 05:59 horas.",
    ),
    "h1_mov_madrugada_28d": (
        "taxeo_actividad_madrugada_28d",
        "Taxeo",
        "Proporción de tiempo en movimiento efectivo durante la madrugada.",
    ),
    "h1_share_manana_28d": (
        "taxeo_porcentaje_turno_manana_28d",
        "Taxeo",
        "Porcentaje de operación en turno mañana (06:00 a 11:59), asociado a menor morosidad.",
    ),
    "h1_share_tarde_28d": (
        "taxeo_porcentaje_turno_tarde_28d",
        "Taxeo",
        "Porcentaje de operación en turno tarde (12:00 a 17:59), asociado a estabilidad de ingresos.",
    ),
    "h4_km_dom_28d": (
        "taxeo_recorrido_medio_domingos_28d",
        "Taxeo",
        "Kilómetros promedio recorridos los días domingo durante las últimas cuatro semanas.",
    ),
    "h5_aprov_feriados_eventos": (
        "taxeo_aprovechamiento_feriados_28d",
        "Taxeo",
        "Nivel de trabajo en feriados y fechas de alta demanda frente al promedio propio del vehículo.",
    ),
    "h15_ratio_km_vispera": (
        "taxeo_impulso_kilometraje_vispera_cuota",
        "Taxeo",
        "Kilometraje en los dos días previos al vencimiento frente al promedio mensual; caídas aquí alertan falta de caja.",
    ),
    "h6a_frac_vel_lenta_28d": (
        "taxeo_porcentaje_trafico_lento_28d",
        "Taxeo",
        "Porcentaje de desplazamiento a baja velocidad (hasta 15 km/h) por congestión o espera de pasajeros.",
    ),
    "h10_lenta_pico_x_nocturno": (
        "taxeo_trafico_hora_punta_y_madrugada",
        "Taxeo",
        "Combinación de baja productividad en hora punta con operación nocturna.",
    ),
    # === AUTOMOVILIDAD Y RUTAS ===
    "delta_km_7d_menos_28d": (
        "ruta_diferencia_km_ultima_semana_vs_mes",
        "Automovilidad y rutas",
        "Diferencia en km/día entre la última semana y el promedio mensual de 28 días.",
    ),
    "ratio_km_7d_vs_28d": (
        "ruta_ritmo_km_semanal_frente_a_mes",
        "Automovilidad y rutas",
        "Ritmo de kilometraje semanal frente al hábito mensual; menor a 1 refleja desaceleración.",
    ),
    "gps_28d_pendiente_km": (
        "ruta_tendencia_diaria_km_28d",
        "Automovilidad y rutas",
        "Pendiente diaria de kilómetros en 28 días; valores negativos muestran pérdida progresiva de ritmo.",
    ),
    "gps_28d_km_std": (
        "ruta_variabilidad_diaria_km_28d",
        "Automovilidad y rutas",
        "Desviación estándar diaria de kilómetros recorridos en el último mes.",
    ),
    "gps_28d_km_total": (
        "ruta_kilometraje_acumulado_28d",
        "Automovilidad y rutas",
        "Distancia total recorrida por la unidad en los últimos 28 días.",
    ),
    "delta_mov_7d_menos_28d": (
        "ruta_variacion_movimiento_7d_vs_28d",
        "Automovilidad y rutas",
        "Cambio en la fracción de tiempo en movimiento durante la última semana frente al mes.",
    ),
    "h8_share_mz_Norte_28d": (
        "ruta_tiempo_zona_lima_norte_28d",
        "Automovilidad y rutas",
        "Proporción de operación en Lima Norte, zona con mayor incidencia histórica de atraso.",
    ),
    "h8_share_mz_Centro_28d": (
        "ruta_tiempo_zona_lima_centro_28d",
        "Automovilidad y rutas",
        "Proporción de operación en Lima Centro, zona asociada a mayor estabilidad de pago.",
    ),
    "h8_share_mz_Oeste_Callao_28d": (
        "ruta_tiempo_zona_callao_oeste_28d",
        "Automovilidad y rutas",
        "Proporción de operación en Callao y Lima Oeste.",
    ),
    "h11_js_cambio_zona_7d_vs_28d": (
        "ruta_cambio_zonas_ultima_semana",
        "Automovilidad y rutas",
        "Qué tanto cambiaron las zonas recorridas esta semana respecto al patrón habitual del mes.",
    ),
    # === MECÁNICA Y SALUD DEL VEHÍCULO ===
    "h2_bat_ext_min_28d": (
        "mecanica_voltaje_min_bateria_principal_28d",
        "Mecánica",
        "Voltaje mínimo registrado en la batería del vehículo; caídas bajo 10.5 V sugieren falla eléctrica o desconexión.",
    ),
    "h2_bat_int_min_28d": (
        "mecanica_voltaje_min_bateria_respaldo_28d",
        "Mecánica",
        "Voltaje mínimo de la batería interna del rastreador, que desciende cuando pierde alimentación principal.",
    ),
    "h2_dias_bat_baja_10_5v_28d": (
        "mecanica_dias_bateria_baja_28d",
        "Mecánica",
        "Cantidad de días con voltaje de batería principal menor a 10.5 V en el último mes.",
    ),
    "h12_mal_uso_noche_por_100km_28d": (
        "mecanica_desgaste_nocturno_por_100km_28d",
        "Mecánica",
        "Eventos de aceleración, frenado y giro brusco en horario nocturno por cada 100 km recorridos.",
    ),
    "gps_7d_eventos_dia": (
        "mecanica_alertas_telemetria_diarias_7d",
        "Mecánica",
        "Promedio diario de alertas registradas por el equipo de rastreo en la última semana.",
    ),
    # === RIESGO COMPUESTO ===
    "riesgo_cruzado_atraso_sobre_km": (
        "riesgo_mora_por_bajo_recorrido",
        "Riesgo compuesto",
        "Indicador combinado de morosidad previa amplificada por bajo kilometraje reciente.",
    ),
    "h16_atraso_x_caida_km": (
        "riesgo_mora_con_desaceleracion_vehiculo",
        "Riesgo compuesto",
        "Interacción entre incumplimiento previo y caída del ritmo de kilómetros respecto al mes.",
    ),
}
