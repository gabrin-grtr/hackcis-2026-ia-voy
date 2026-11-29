# Catálogo maestro e interpretación de señales (Fase 1 consolidada)

Dataset consolidado: `/home/gartur/Dev Projects/IA-voy/data/features/dataset_maestro_limpio.parquet` (`3481` filas × `42` columnas).

## 1. Interpretación por dominio de negocio
* **Leasing**: la demora en el primer abono, su irregularidad semanal y las cuotas fraccionadas marcan el riesgo financiero base.
* **Taxeo**: operar en turnos de madrugada eleva el riesgo de atraso, mientras que los turnos de mañana y tarde, el aprovechamiento de feriados y sostener el kilometraje en la víspera de la cuota protegen la liquidez.
* **Automovilidad y rutas**: la caída de kilómetros frente al hábito de 28 días, el cambio brusco de zonas y la concentración en Lima Norte o Callao/Oeste anticipan deterioro operativo.
* **Mecánica**: las caídas de batería por debajo de `10.5 V` y el desgaste nocturno por cada `100 km` reflejan posibles fallas eléctricas, desconexiones o sobreexigencia de la unidad.

## 2. Diccionario de variables unificadas
| Variable de negocio | Dominio | Variable técnica origen | Interpretación operativa |
|:---|:---|:---|:---|
| `leasing_demora_media_primer_pago_dias` | Leasing | `fin_dias_primer_pago_media` | Promedio histórico de días que tarda el conductor en hacer su primer abono respecto al vencimiento. |
| `leasing_irregularidad_dias_pago` | Leasing | `fin_dias_primer_pago_std` | Variabilidad en los días de pago; mide qué tan impredecible es el cumplimiento semanal. |
| `leasing_tasa_incumplimiento_previo` | Leasing | `fin_tasa_atraso_prev` | Proporción de cuotas pasadas que superaron 7 o más días de atraso. |
| `leasing_atrasos_ultimas_2_cuotas` | Leasing | `fin_atrasos_ult2` | Cantidad de atrasos graves acumulados en las dos cuotas inmediatamente anteriores. |
| `leasing_cuotas_fraccionadas_recientes` | Leasing | `fin_racha_fraccionada_2w` | Número de cuotas recientes bajo acuerdo de pago fraccionado. |
| `leasing_numero_cuota_contrato` | Leasing | `fin_antiguedad_cuota` | Antigüedad del contrato medida por el número de cuota semanal en curso. |
| `leasing_semanas_historial` | Leasing | `fin_cuotas_previas` | Cantidad de semanas previas observadas dentro del periodo analizado. |
| `taxeo_predominio_madrugada_sobre_dia_28d` | Taxeo | `h1_ratio_madrugada_vs_dia_28d` | Cuántas veces más opera de madrugada frente al horario diurno (mañana y tarde); valores altos reflejan desplazamiento nocturno. |
| `taxeo_porcentaje_manejo_madrugada_28d` | Taxeo | `h1_share_madrugada_28d` | Porcentaje de la actividad registrada entre las 22:00 y las 05:59 horas. |
| `taxeo_actividad_madrugada_28d` | Taxeo | `h1_mov_madrugada_28d` | Proporción de tiempo en movimiento efectivo durante la madrugada. |
| `taxeo_porcentaje_turno_manana_28d` | Taxeo | `h1_share_manana_28d` | Porcentaje de operación en turno mañana (06:00 a 11:59), asociado a menor morosidad. |
| `taxeo_porcentaje_turno_tarde_28d` | Taxeo | `h1_share_tarde_28d` | Porcentaje de operación en turno tarde (12:00 a 17:59), asociado a estabilidad de ingresos. |
| `taxeo_recorrido_medio_domingos_28d` | Taxeo | `h4_km_dom_28d` | Kilómetros promedio recorridos los días domingo durante las últimas cuatro semanas. |
| `taxeo_aprovechamiento_feriados_28d` | Taxeo | `h5_aprov_feriados_eventos` | Nivel de trabajo en feriados y fechas de alta demanda frente al promedio propio del vehículo. |
| `taxeo_impulso_kilometraje_vispera_cuota` | Taxeo | `h15_ratio_km_vispera` | Kilometraje en los dos días previos al vencimiento frente al promedio mensual; caídas aquí alertan falta de caja. |
| `taxeo_porcentaje_trafico_lento_28d` | Taxeo | `h6a_frac_vel_lenta_28d` | Porcentaje de desplazamiento a baja velocidad (hasta 15 km/h) por congestión o espera de pasajeros. |
| `taxeo_trafico_hora_punta_y_madrugada` | Taxeo | `h10_lenta_pico_x_nocturno` | Combinación de baja productividad en hora punta con operación nocturna. |
| `ruta_diferencia_km_ultima_semana_vs_mes` | Automovilidad y rutas | `delta_km_7d_menos_28d` | Diferencia en km/día entre la última semana y el promedio mensual de 28 días. |
| `ruta_ritmo_km_semanal_frente_a_mes` | Automovilidad y rutas | `ratio_km_7d_vs_28d` | Ritmo de kilometraje semanal frente al hábito mensual; menor a 1 refleja desaceleración. |
| `ruta_tendencia_diaria_km_28d` | Automovilidad y rutas | `gps_28d_pendiente_km` | Pendiente diaria de kilómetros en 28 días; valores negativos muestran pérdida progresiva de ritmo. |
| `ruta_variabilidad_diaria_km_28d` | Automovilidad y rutas | `gps_28d_km_std` | Desviación estándar diaria de kilómetros recorridos en el último mes. |
| `ruta_kilometraje_acumulado_28d` | Automovilidad y rutas | `gps_28d_km_total` | Distancia total recorrida por la unidad en los últimos 28 días. |
| `ruta_variacion_movimiento_7d_vs_28d` | Automovilidad y rutas | `delta_mov_7d_menos_28d` | Cambio en la fracción de tiempo en movimiento durante la última semana frente al mes. |
| `ruta_tiempo_zona_lima_norte_28d` | Automovilidad y rutas | `h8_share_mz_Norte_28d` | Proporción de operación en Lima Norte, zona con mayor incidencia histórica de atraso. |
| `ruta_tiempo_zona_lima_centro_28d` | Automovilidad y rutas | `h8_share_mz_Centro_28d` | Proporción de operación en Lima Centro, zona asociada a mayor estabilidad de pago. |
| `ruta_tiempo_zona_callao_oeste_28d` | Automovilidad y rutas | `h8_share_mz_Oeste_Callao_28d` | Proporción de operación en Callao y Lima Oeste. |
| `ruta_cambio_zonas_ultima_semana` | Automovilidad y rutas | `h11_js_cambio_zona_7d_vs_28d` | Qué tanto cambiaron las zonas recorridas esta semana respecto al patrón habitual del mes. |
| `mecanica_voltaje_min_bateria_principal_28d` | Mecánica | `h2_bat_ext_min_28d` | Voltaje mínimo registrado en la batería del vehículo; caídas bajo 10.5 V sugieren falla eléctrica o desconexión. |
| `mecanica_voltaje_min_bateria_respaldo_28d` | Mecánica | `h2_bat_int_min_28d` | Voltaje mínimo de la batería interna del rastreador, que desciende cuando pierde alimentación principal. |
| `mecanica_dias_bateria_baja_28d` | Mecánica | `h2_dias_bat_baja_10_5v_28d` | Cantidad de días con voltaje de batería principal menor a 10.5 V en el último mes. |
| `mecanica_desgaste_nocturno_por_100km_28d` | Mecánica | `h12_mal_uso_noche_por_100km_28d` | Eventos de aceleración, frenado y giro brusco en horario nocturno por cada 100 km recorridos. |
| `mecanica_alertas_telemetria_diarias_7d` | Mecánica | `gps_7d_eventos_dia` | Promedio diario de alertas registradas por el equipo de rastreo en la última semana. |
| `riesgo_mora_por_bajo_recorrido` | Riesgo compuesto | `riesgo_cruzado_atraso_sobre_km` | Indicador combinado de morosidad previa amplificada por bajo kilometraje reciente. |
| `riesgo_mora_con_desaceleracion_vehiculo` | Riesgo compuesto | `h16_atraso_x_caida_km` | Interacción entre incumplimiento previo y caída del ritmo de kilómetros respecto al mes. |
| `ruta_macrozona_dominante_28d` | Automovilidad y rutas | `macrozona_dom_28d` | Macro-zona principal donde operó el vehículo en las últimas 4 semanas. |