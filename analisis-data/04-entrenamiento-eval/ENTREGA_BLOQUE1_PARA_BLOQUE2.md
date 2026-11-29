# Entrega técnica del Bloque 1: salidas, resultados, productos y guía para el Bloque 2

Este documento consolida todos los productos, variables preprocesadas, métricas estadísticas, salidas de modelos y recomendaciones operativas generadas al cierre del Bloque 1 (predicción de riesgo de atraso ≥ 7 días), para que el equipo pueda construir el Bloque 2 (motor de acciones de cobranza) o continuar mejorando la capacidad predictiva del Bloque 1.

---

## 1. Productos y artefactos disponibles

### 1.1. Dataset integral de salida del Bloque 1 (sin exclusiones)

Generado por [exportar_bloque1.py](file:///home/gartur/Dev%20Projects/IA-voy/src/pipeline_ia/exportar_bloque1.py) bajo validación cronológica estricta *rolling-origin* (sin fuga temporal: cada semana se predice con un modelo entrenado únicamente en semanas anteriores):

* **Tabla completa (Parquet y CSV):** [bloque1_salidas_completas.parquet](file:///home/gartur/Dev%20Projects/IA-voy/data/processed/bloque1_salidas_completas.parquet) y [bloque1_salidas_completas.csv](file:///home/gartur/Dev%20Projects/IA-voy/data/processed/bloque1_salidas_completas.csv) (`3,481` filas × `129` columnas; `2,486` filas con predicción fuera de muestra en las semanas `39–43`).
* **Resumen numérico en JSON:** [bloque1_metricas_resumen.json](file:///home/gartur/Dev%20Projects/IA-voy/data/processed/bloque1_metricas_resumen.json).

### 1.2. Código fuente modular en `src/pipeline_ia/`

* [ingesta_pagos.py](file:///home/gartur/Dev%20Projects/IA-voy/src/pipeline_ia/ingesta_pagos.py): ingesta y limpieza de cuotas y pagos históricos.
* [procesamiento_gps.py](file:///home/gartur/Dev%20Projects/IA-voy/src/pipeline_ia/procesamiento_gps.py): procesamiento de los `4,482` archivos `.json.gz` de telemetría diaria.
* [extractor_microdinamica.py](file:///home/gartur/Dev%20Projects/IA-voy/src/pipeline_ia/extractor_microdinamica.py): extracción de viajes, duración, paradas cortas/largas, hora de arranque y amplitud de jornada diaria.
* [catalogo_senales.py](file:///home/gartur/Dev%20Projects/IA-voy/src/pipeline_ia/catalogo_senales.py): diccionario unificado de señales de negocio (leasing, taxeo, ruta, mecánica y riesgo).
* [config_modelo.py](file:///home/gartur/Dev%20Projects/IA-voy/src/pipeline_ia/config_modelo.py): listas de variables de referencia (`COLS_5_PAGOS`, `COLS_15_COMPACTAS`, `COLS_ESPECIALISTA_AL_DIA`) y configuración de particiones.
* [exportar_bloque1.py](file:///home/gartur/Dev%20Projects/IA-voy/src/pipeline_ia/exportar_bloque1.py): script reproducible que une todas las variables preprocesadas, ejecuta los modelos estadísticos y robustos semana a semana, y exporta el entregable unificado.

### 1.3. Datos procesados, *features* y modelos serializados

* **Datos base:** `pagos_historia.parquet`, `pagos_evaluacion.parquet`, `gps_diario.parquet`, `gps_diario_avanzado.parquet` (`30,876` × `45`), `gps_microdinamica_diaria.parquet` (`30,876` × `9`) en `data/processed/`.
* **Matrices de *features*:** `dataset_maestro_limpio.parquet` (`3,481` × `42`), `eda_features_1b.parquet` (`3,481` × `68`), `interacciones_validadas.parquet` en `data/features/`.
* **Modelos entrenados:** `modelos_bloque1_finos.pkl` y `stacking_bloque1_profundo.pkl` en `models/`.
* **Reportes experimentales:** todos los experimentos y comparativas están documentados en `analisis-data/04-entrenamiento-eval/`, con síntesis en [RESUMEN_COMPLETO_MODELADO_Y_PIPELINES.md](file:///home/gartur/Dev%20Projects/IA-voy/analisis-data/04-entrenamiento-eval/RESUMEN_COMPLETO_MODELADO_Y_PIPELINES.md).

---

## 2. Contrato de columnas en `bloque1_salidas_completas` (`129` columnas)

No se excluyó ninguna variable en el proceso. El archivo contiene seis grupos de columnas:

1. **Identificadores y variable objetivo (`7` columnas):**
   `codigo_cliente`, `codigo_unidad`, `num_cuota`, `fecha_esperada`, `semana_iso`, `target_observable`, `atraso_7d_o_mas`.
2. **Variables depuradas de negocio (`36` columnas de `dataset_maestro_limpio`):**
   * *Leasing / pagos:* `leasing_demora_media_primer_pago_dias`, `leasing_irregularidad_dias_pago`, `leasing_tasa_incumplimiento_previo`, `leasing_atrasos_ultimas_2_cuotas`, `leasing_cuotas_fraccionadas_recientes`, `leasing_numero_cuota_contrato`, `leasing_semanas_historial`.
   * *Taxeo / turnos:* `taxeo_predominio_madrugada_sobre_dia_28d`, `taxeo_porcentaje_manejo_madrugada_28d`, `taxeo_actividad_madrugada_28d`, `taxeo_porcentaje_turno_manana_28d`, `taxeo_porcentaje_turno_tarde_28d`, `taxeo_recorrido_medio_domingos_28d`, `taxeo_aprovechamiento_feriados_28d`, `taxeo_impulso_kilometraje_vispera_cuota`, `taxeo_porcentaje_trafico_lento_28d`, `taxeo_trafico_hora_punta_y_madrugada`.
   * *Ruta / movilidad:* `ruta_diferencia_km_ultima_semana_vs_mes`, `ruta_ritmo_km_semanal_frente_a_mes`, `ruta_desviacion_ritmo_U`, `ruta_tendencia_diaria_km_28d`, `ruta_variabilidad_diaria_km_28d`, `ruta_kilometraje_acumulado_28d`, `ruta_variacion_movimiento_7d_vs_28d`, `ruta_tiempo_zona_lima_norte_28d`, `ruta_tiempo_zona_lima_centro_28d`, `ruta_tiempo_zona_callao_oeste_28d`, `ruta_cambio_zonas_ultima_semana`, `ruta_macrozona_dominante_28d`.
   * *Mecánica / riesgo compuesto:* `mecanica_voltaje_min_bateria_principal_28d`, `mecanica_voltaje_min_bateria_respaldo_28d`, `mecanica_dias_bateria_baja_28d`, `mecanica_desgaste_nocturno_por_100km_28d`, `mecanica_alertas_telemetria_diarias_7d`, `riesgo_mora_por_bajo_recorrido`, `riesgo_mora_con_desaceleracion_vehiculo`.
3. **Micro-dinámica de viajes, *z-scores* propios y estado previo (`13` columnas):**
   `z_unidad_km_7d`, `z_unidad_viajes_7d`, `z_unidad_horas_drive_7d`, `z_unidad_hora_arranque_7d`, `micro_viajes_media_7d`, `micro_duracion_viaje_7d`, `micro_amplitud_jornada_7d`, `micro_paradas_cortas_7d`, `micro_paradas_largas_7d`, `micro_ratio_parada_corta_vs_larga_7d`, `micro_km_desde_ultimo_pago`, `micro_dias_desde_ultimo_pago`, `impaga_al_momento_prev`.
4. **Variables granulares crudas de `eda_features_1b` (`61` columnas):**
   Todas las métricas detalladas `fin_*` y `h1_*` a `h16_*` (incluyendo kilómetros por día de semana `h4_km_lun_28d`–`h4_km_dom_28d`, eventos de conducción brusca, tiempo ciego sin GNSS `h14_sin_gnss_frac_7d`, `h14_firma_evasion_7d`, salidas de Lima, *shares* por macrozona e interacciones).
5. **Salidas de modelos estadísticos y robustos (`8` columnas, fuera de muestra en `semana_iso` `39–43`):**
   * `stat_prob_lineal_15v`: regresión logística lineal sobre `15` variables.
   * `stat_prob_splines_15v`: regresión logística con *splines* cúbicos sobre `15` variables.
   * `mod_prob_solo_pagos`: referencia base (`CatBoost` con `5` variables de pagos).
   * `mod_prob_catboost_enriquecido`: `CatBoost` con variables depuradas + micro-dinámica + `impaga_al_momento_prev`.
   * `mod_prob_xgboost_enriquecido`: `XGBoost` sobre el mismo conjunto numérico enriquecido.
   * `mod_prob_robusto_ensamble`: mezcla `0.55 * CatBoost + 0.45 * XGBoost`.
   * `mod_prob_especialista_al_dia`: especialista `CatBoost` entrenado solo en contratos sin mora previa (`leasing_tasa_incumplimiento_previo == 0`).
   * `mod_prob_final_bloque1`: probabilidad final recomendada (combina el ensamble robusto con el especialista en contratos al día).
6. **Variables operativas listas para el Bloque 2 (`4` columnas):**
   * `carril_cliente`: `"Al dia"` o `"Con mora previa"`.
   * `rank_semanal_pct`: percentil de riesgo dentro de cada semana (`0` a `100`).
   * `top_20_alerta`: `1` si entra en el cupo prioritario del Top `20 %` semanal, `0` en caso contrario.
   * `nivel_riesgo_sugerido`: `"Critico (Top 10 %)"`, `"Alto (Top 10-20 %)"`, `"Moderado (20-40 %)"`, `"Bajo (>40 %)"`.

---

## 3. Resultados consolidados hasta ahora

### 3.1. Desempeño semanal en `exportar_bloque1.py` (semanas `39–43`, validación *rolling-origin*)

| Semana | Cuotas | Cupo Top 20 % | Atrasos reales | Solo pagos (captura / techo / AUC) | Splines 15v (captura / techo / AUC) | Final Bloque 1 (captura / techo / AUC) |
| :--- | ---: | ---: | ---: | :--- | :--- | :--- |
| `39` | `497` | `100` | `105` | `73` / `73.00 %` / `0.8919` | `69` / `69.00 %` / `0.8678` | `73` / `73.00 %` / **`0.9159`** |
| `40` | `497` | `100` | `101` | `68` / `68.00 %` / `0.8791` | `68` / `68.00 %` / `0.8281` | `68` / `68.00 %` / **`0.9050`** |
| `41` | `498` | `100` | `112` | `72` / `72.00 %` / `0.8855` | `69` / `69.00 %` / `0.8828` | **`73`** / **`73.00 %`** / **`0.8979`** |
| `42` | `498` | `100` | `106` | `73` / `73.00 %` / `0.8959` | `73` / `73.00 %` / `0.8814` | **`75`** / **`75.00 %`** / **`0.9139`** |
| `43` | `496` | `100` | `126` | `85` / `85.00 %` / `0.9181` | `84` / `84.00 %` / `0.9146` | **`89`** / **`89.00 %`** / **`0.9403`** |

* **Semanas `42–43` acumuladas (`232` atrasos reales, cupo `200` en evaluación semanal):** el modelo final captura **`164 / 232`** atrasos reales frente a `158 / 232` de solo pagos (`+6` casos reales detectados). En la última semana (`43`), alcanza **`89.00 %`** del techo máximo posible del cupo Top `20 %` (`AUC-ROC = 0.9403`, `PR-AUC = 0.8821`).
* **Mora nueva (contratos al día):** en evaluación *rolling-origin* (`semanas 39–43`), la cascada especializada con micro-dinámica eleva la efectividad Top `20 %` en clientes al día de `52.81 %` (solo pagos) a **`65.31 %`** (`+12.50` puntos porcentuales; `+23.67 %` de mejora relativa) y el `AUC` de `0.7115` a **`0.7887`**.
* **Eficiencia e inferencia:** el esquema compacto de `15` variables infiere `994` cuotas en `9.9 ms` (`156.9 KB`), y el esquema maestro de `35` variables en `10.4 ms` (`193.8 KB`).

---

## 4. Sugerencias para el equipo

### 4.1. Cómo usar estas salidas en el Bloque 2 (`src/motor_cobranza/`)

1. **Priorización por cupo (`top_20_alerta` y `nivel_riesgo_sugerido`):** usar `mod_prob_final_bloque1` y `rank_semanal_pct` para respetar la restricción operativa del Top `20 %` semanal, diferenciando entre nivel `Critico (Top 10 %)` (gestión inmediata) y `Alto (Top 10-20 %)` (gestión preventiva).
2. **Segmentación por carril (`carril_cliente` + `impaga_al_momento_prev`):**
   * Si `carril_cliente == "Al dia"` y `top_20_alerta == 1`: evitar cobranza agresiva; el cliente nunca ha fallado, pero su telemetría muestra deterioro temprano. Usar recordatorio amable o verificación operativa.
   * Si `impaga_al_momento_prev == 1`: el contrato arrastra cuota previa impaga; activar protocolo de regularización y fraccionamiento o promesa de pago.
3. **Explicabilidad y guion de contacto usando las variables GPS exportadas:** el motor de reglas del Bloque 2 puede leer directamente las señales del archivo para personalizar la acción:
   * **Alerta mecánica / batería** (`mecanica_dias_bateria_baja_28d >= 2` o `mecanica_voltaje_min_bateria_principal_28d < 10.5`): contacto de soporte técnico/taller preventivo antes de exigir pago, porque la caída de ingresos puede deberse a falla eléctrica.
   * **Desaceleración severa de actividad** (`z_unidad_km_7d <= -1.0` o `z_unidad_viajes_7d <= -1.0`): verificar si el vehículo está detenido, en mantenimiento o con cambio de conductor.
   * **Evasión o pérdida de señal** (`h14_firma_evasion_7d > 0` o `h14_sin_gnss_frac_7d` alto): alerta de auditoría de equipo GPS y verificación de paradero.
   * **Esfuerzo de víspera positivo** (`taxeo_impulso_kilometraje_vispera_cuota > 1.2` y `micro_km_desde_ultimo_pago` alto): el conductor está trabajando para juntar la cuota; enviar recordatorio automático de canales de pago en lugar de llamada de presión.
4. **Cumplimiento normativo (Ley 29733):** no exponer ubicaciones exactas ni rutas personales al usuario final; traducir las señales a motivos agregados de negocio (por ejemplo, «baja actividad reciente» o «alerta de batería»).

### 4.2. Cómo continuar o mejorar el modelo del Bloque 1

* **Lo que no conviene repetir (ya descartado empíricamente):**
  * Inyectar decenas de interacciones binarias/ternarias en modelos lineales redujo el desempeño (`66.81 %` frente a `68.53 %`).
  * `MLP` tabular puro (`66.00 %` efect. Top `20 %`) y `LGBMRanker` semanal (`70.40 %`) quedaron muy por debajo de `CatBoost` y `XGBoost` debido al tamaño acotado de la muestra (`~2,000–3,000` filas).
* **Líneas prometedoras para subir aún más el desempeño:**
  1. **Calibración isotónica o de Platt por carril (`Al dia` vs `Con mora previa`):** hoy los pesos del ensamble (`0.55` / `0.45`) son fijos; calibrar las probabilidades por separado mejora la fusión en el borde del Top `20 %`.
  2. **Ventana temporal de `14` días en el tensor secuencial:** la red `CNN + BiGRU` usó `28` días; probar ventanas más cortas (`7–14` días) con las columnas de `gps_microdinamica_diaria.parquet` (`n_viajes_dia`, `horas_drive_dia`, `hora_primer_viaje`).
  3. **Variables de contexto financiero más ricas:** incorporar monto de cuota, días transcurridos desde el último abono parcial (no solo cuota completada) y tendencia de fraccionamiento.
  4. **Ajuste de hiperparámetros con validación *rolling-origin*:** optimizar profundidad y regularización de `CatBoost`/`XGBoost` maximizando `PR-AUC` específicamente en el subgrupo `Al dia`.
