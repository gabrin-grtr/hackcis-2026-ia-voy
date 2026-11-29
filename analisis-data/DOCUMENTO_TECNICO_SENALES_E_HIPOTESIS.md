# Documentación técnica de señales, hipótesis validadas y relaciones estadísticas

Este documento consolida las señales estadísticamente aprobadas sobre `data/features/dataset_maestro_limpio.parquet` (`3,481` cuotas observables de `498` contratos en semanas ISO `37` a `43`, tasa base de atraso $\ge 7$ días de `20.86 %`), explicando su definición, dominio real, método de cálculo, relación estadística e interpretación operativa.

---

## 1. Método general de procesamiento y derivación

Todas las variables respetan la regla punto en el tiempo: para cada cuota con vencimiento $T$, únicamente se procesan pagos y telemetría GPS estrictamente anteriores a $T$ (hasta el `2026-10-31`). Asimismo, se aplicaron cuatro controles base antes de derivar las métricas:

1. **Deduplicación y zona horaria**: purga de posiciones y eventos repetidos, convirtiendo eventos UTC a hora Lima (`America/Lima`).
2. **Separación de tiempo ciego**: los días sin reportes GPS se marcan con `sin_reportes = 1` y sus métricas de actividad permanecen en `NaN`, evitando confundir falta de señal con `0 km`.
3. **Movimiento efectivo y odómetro**: se ignora el sensor `Encendido` y se mide movimiento con velocidad (`s > 0`). El kilometraje diario se obtiene sumando incrementos positivos de `Odómetro Total` (`0` a `100 km` entre pings consecutivos, tope físico diario de `800 km`).
4. **Criterios de validación estadística**: solo se promovieron señales que superaron corrección por múltiples comparaciones (`FDR < 0.05`) y tamaño de efecto mínimo (`|rho| >= 0.06`, `IV >= 0.02`, `KS >= 0.08` o `MI >= 0.005`).

![Clustermap de correlaciones del catálogo maestro](01-eda-correlaciones/graficos_maestro/06_clustermap_correlaciones_maestro.png)

---

## 2. Bloque Leasing (historial financiero del contrato)

Mide la puntualidad, dispersión y reincidencia de pagos observados antes de la cuota actual.

| Variable | Definición | Dominio (`min \| med \| max`) | Método de derivación | Relación e interpretación |
| :--- | :--- | :--- | :--- | :--- |
| `leasing_demora_media_primer_pago_dias` | Días promedio hasta el primer abono. | `-20.0 \| 0.5 \| 18.5` días | Media de `dias_hasta_primer_pago` en cuotas previas pagadas antes de $T$. | Principal predictor (`rho = +0.52`, `IV = 2.54`). Mayor demora habitual eleva drásticamente el riesgo. |
| `leasing_tasa_incumplimiento_previo` | Proporción de cuotas pasadas con atraso $\ge 7$ días. | `0.0 \| 0.0 \| 0.857` | Fracción de cuotas previas vencidas con mora conocida antes de $T$. | Relación positiva fuerte (`rho = +0.52`, `IV = 1.62`); captura reincidencia estructural. |
| `leasing_irregularidad_dias_pago` | Variabilidad en los días de pago. | `0.0 \| 0.82 \| 8.36` días | Desviación estándar de `dias_hasta_primer_pago` previo a $T$. | Relación positiva (`rho = +0.35`, `IV = 0.94`); la desorganización de abonos precede al atraso. |
| `leasing_atrasos_ultimas_2_cuotas` | Atrasos en las últimas dos cuotas. | `0 \| 0 \| 1` | Suma de atrasos $\ge 7$ días conocidos en las dos semanas previas. | Relación positiva fuerte; arrastrar morosidad inmediata indica estrés de caja vigente y alta probabilidad de reincidir. |
| `leasing_cuotas_fraccionadas_recientes` | Acuerdos fraccionados en las últimas dos semanas. | `0 \| 0 \| 2` | Conteo de cuotas previas con comentario `Fraccionada`. | Relación positiva (`rho = +0.12`, `p_adj < 1e-10`). En historia global, las cuotas fraccionadas registran `85.34 %` de atraso. |
| `leasing_numero_cuota_contrato` | Antigüedad semanal del contrato. | `3 \| 44 \| 241` | Número de cuota vigente en el Excel. | Relación positiva leve (`rho = +0.135`, `IV = 0.148`); contratos más maduros muestran ligero desgaste acumulado. |

---

## 3. Bloque Taxeo (turnos, horarios y fechas clave)

Evalúa cuándo opera el vehículo y si aprovecha los momentos de mayor demanda comercial.

| Variable | Definición | Dominio (`min \| med \| max`) | Método de derivación | Relación e interpretación |
| :--- | :--- | :--- | :--- | :--- |
| `taxeo_predominio_madrugada_sobre_dia_28d` | Cuántas veces más opera de madrugada frente al día. | `0.049 \| 0.403 \| 3.725` | `(share_madrugada + 0.01) / (share_manana + share_tarde + 0.01)` en `28d`. | Relación positiva (`rho = +0.129`, `IV = 0.173`). Desplazarse hacia la madrugada eleva la probabilidad de mora. |
| `taxeo_porcentaje_manejo_madrugada_28d` | Porcentaje de operación entre `22:00` y `05:59`. | `0.035 \| 0.218 \| 0.625` | Puntos entre `22:00` y `05:59` sobre el total diario con señal (`28d`). | Relación positiva (`rho = +0.131`, `IV = 0.152`). Trabajar de madrugada suele reflejar búsqueda de ingresos fuera de horario regular o cambio de conductor. |
| `taxeo_actividad_madrugada_28d` | Fracción en movimiento efectivo de madrugada. | `0.0 \| 0.371 \| 0.989` | Puntos con `s > 0` sobre puntos totales en madrugada (`28d`). | Relación positiva (`rho = +0.102`, `KS = 0.172`). Mantener el vehículo rodando de noche aumenta desgaste y coincide con mayor morosidad. |
| `taxeo_porcentaje_turno_manana_28d` | Porcentaje de operación entre `06:00` y `11:59`. | `0.009 \| 0.249 \| 0.583` | Puntos en horario mañana sobre el total diario (`28d`). | **Relación negativa protectora** (`rho = -0.082`, `IV = 0.126`). Trabajar de mañana reduce el atraso. |
| `taxeo_porcentaje_turno_tarde_28d` | Porcentaje de operación entre `12:00` y `17:59`. | `0.006 \| 0.311 \| 0.536` | Puntos en horario tarde sobre el total diario (`28d`). | **Relación negativa protectora** (`rho = -0.074`, `IV = 0.077`). Quienes cubren la tarde sostienen flujo constante de carreras diurnas y cumplen mejor su cuota. |
| `taxeo_aprovechamiento_feriados_28d` | Rendimiento en feriados frente al promedio propio. | `0.0 \| 1.046 \| 7.509` | `km` promedio en feriados/eventos (`8–11 oct`, `31 oct`) dividido entre `km` medio `28d`. | **Relación negativa protectora** (`rho = -0.081`, `IV = 0.095`). Quien no aprovecha picos de demanda cae más en atraso. |
| `taxeo_impulso_kilometraje_vispera_cuota` | Actividad en la víspera (`t-2` y `t-1`) frente al mes. | `0.0 \| 0.971 \| 7.828` | `km` promedio en los `2` días previos a $T$ dividido entre `km` medio `28d`. | **Relación negativa** (`rho = -0.043` global; `-0.073` y `IV = 0.099` en mora nueva). Caer justo antes de la cuota anticipa impago. |
| `taxeo_recorrido_medio_domingos_28d` | Kilometraje promedio en días domingo. | `0.0 \| 146.3 \| 521.0` km | Media de `km_recorridos` los domingos dentro de los `28d` previos. | Relación positiva leve (`rho = +0.058`, `IV = 0.058`). Exigir alto kilometraje en domingo sugiere necesidad de compensar días previos poco productivos. |
| `taxeo_porcentaje_trafico_lento_28d` | Fracción en movimiento lento (`0 < s <= 15 km/h`). | `0.183 \| 0.352 \| 1.000` | Puntos con `0 < s <= 15` sobre puntos en movimiento (`28d`). | Correlaciona con horas de detención (`rho = +0.247`, `p = 2.7e-49`); refleja congestión o merodeo improductivo que reduce ingresos por hora. |
| `taxeo_trafico_hora_punta_y_madrugada` | Interacción de lentitud en hora punta y madrugada. | `0.012 \| 0.085 \| 0.532` | Producto de fracción lenta en hora punta (`07–10`, `17–20 h`) por peso de madrugada. | Relación positiva (`rho = +0.107`, `IV = 0.138`). Combinar atascos en hora punta con trabajo nocturno erosiona la rentabilidad diaria. |

![Distribución de turnos de taxeo según estado de mora](01-eda-correlaciones/graficos_maestro/02_violines_turnos_taxeo.png)

---

## 4. Bloque Automovilidad y rutas (ritmo, tendencias y macro-zonas)

Mide cambios respecto al propio hábito de conducción y el patrón geográfico agregado (respetando la Ley 29733 sin reconstruir domicilios).

| Variable | Definición | Dominio (`min \| med \| max`) | Método de derivación | Relación e interpretación |
| :--- | :--- | :--- | :--- | :--- |
| `ruta_diferencia_km_ultima_semana_vs_mes` | Diferencia en km diarios (`7d` frente a `28d`). | `-164.0 \| 0.0 \| 157.7` km/d | `km_medio_7d - km_medio_28d`. | **Relación negativa** (`rho = -0.061`, `IV = 0.102`). Perder ritmo respecto al mes propio anticipa atraso. |
| `ruta_ritmo_km_semanal_frente_a_mes` | Razón de kilometraje semanal frente al mensual. | `0.0 \| 0.992 \| 3.819` | `km_medio_7d / (km_medio_28d + 1)`. | **Relación negativa** (`IV = 0.068`, `KS = 0.094`). Valores bajos reflejan frenazo operativo. |
| `ruta_tendencia_diaria_km_28d` | Pendiente diaria de kilómetros en `28` días. | `-39.3 \| -0.05 \| 45.0` km/d | Pendiente de regresión lineal local sobre `km_recorridos` (`28d`). | **Relación negativa** (`rho = -0.069`, `p_adj = 0.0003`). Tendencias descendentes preceden a la mora. |
| `ruta_variacion_movimiento_7d_vs_28d` | Cambio en la fracción de tiempo en movimiento. | `-0.464 \| 0.0 \| 0.407` | `frac_mov_7d - frac_mov_28d`. | **Relación negativa** (`rho = -0.064`, `IV = 0.059`). Reducir las horas efectivas de rodaje frente al hábito mensual anticipa menor recaudación. |
| `ruta_variabilidad_diaria_km_28d` | Dispersión diaria de kilómetros en `28` días. | `0.0 \| 53.1 \| 141.3` km | Desviación estándar de `km_recorridos` en días con señal. | Relación positiva (`rho = +0.067`, `IV = 0.068`); jornadas erráticas reflejan inestabilidad laboral que dificulta juntar la cuota. |
| `ruta_kilometraje_acumulado_28d` | Kilometraje total recorrido en el último mes. | `0.0 \| 2860.0 \| 9550.4` km | Suma de `km_recorridos` en días con señal (`28d`). | Relación positiva leve (`IV = 0.036`, `KS = 0.084`). Kilometrajes extremos reflejan sobreexigencia continua para cubrir gastos y cuota. |
| `ruta_cambio_zonas_ultima_semana` | Divergencia espacial entre última semana y mes. | `0.0 \| 0.071 \| 0.612` | Distancia Jensen-Shannon de macro-zonas entre `7d` y `28d`. | Relación positiva (`rho = +0.076`, `p_adj = 4.8e-5`). Cambiar de zonas habituales alerta posible cambio de turno o uso. |
| `ruta_tiempo_zona_lima_norte_28d` | Fracción de operación en Lima Norte. | `0.0 \| 0.029 \| 1.000` | Proporción de pings en macro-zona Norte (`28d`). | Relación positiva (`rho = +0.074`, `IV = 0.082`). Operar concentrado en Lima Norte presenta mayor incidencia de atraso por tarifas o congestión. |
| `ruta_tiempo_zona_callao_oeste_28d` | Fracción de operación en Callao y Lima Oeste. | `0.0 \| 0.078 \| 1.000` | Proporción de pings en macro-zona Oeste/Callao (`28d`). | Relación positiva (`rho = +0.042`, `p_adj = 0.036`). Comparte la mayor tasa de morosidad observada en las zonas periféricas oeste. |
| `ruta_tiempo_zona_lima_centro_28d` | Fracción de operación en Lima Centro. | `0.0 \| 0.363 \| 1.000` | Proporción de pings en macro-zona Centro (`28d`). | **Relación negativa protectora** (`rho = -0.057`, `IV = 0.059`). Trabajar en zonas céntricas ofrece demanda más estable y menor morosidad. |
| `ruta_macrozona_dominante_28d` | Macro-zona principal de operación (`28d`). | `6` categorías (`Centro`: `1,616` ... `Fuera_Lima`: `21`) | Moda de la macro-zona diaria en los últimos `28` días. | Prueba Chi-cuadrado significativa (`chi2 = 14.05`, `p = 0.0153`): Callao/Oeste (`25.13 %`) y Norte (`23.58 %`) superan a Centro (`19.80 %`), Sur (`18.48 %`) y Este (`17.06 %`). |

![Tasa de morosidad según macro-zona dominante](01-eda-correlaciones/graficos_maestro/01_barras_macrozona_morosidad.png)

![Tasa de atraso según tramos operativos de negocio](01-eda-correlaciones/graficos_maestro/03_tramos_negocio_riesgo_gps.png)

---

## 5. Bloque Mecánica y salud del vehículo

Monitorea señales eléctricas y exigencia física del vehículo en horarios de riesgo.

| Variable | Definición | Dominio (`min \| med \| max`) | Método de derivación | Relación e interpretación |
| :--- | :--- | :--- | :--- | :--- |
| `mecanica_voltaje_min_bateria_principal_28d` | Voltaje mínimo de la batería externa del auto. | `0.0 \| 11.23 \| 14.05` V | Mínimo de `Batería Ext` en días con señal (`28d`). | **Relación negativa** (`rho = -0.069`, `p_adj = 0.00025`). Caídas eléctricas preceden al atraso. |
| `mecanica_dias_bateria_baja_28d` | Días con batería principal bajo `10.5 V`. | `0 \| 0 \| 28` días | Conteo de días en `28d` con `bat_ext_min < 10.5 V`. | Relación positiva (`rho = +0.083`, `p_adj = 7.8e-6`); además sobrevive en **mora nueva** (`KS = 0.088`), alertando falla eléctrica o desconexión antes de impagar. |
| `mecanica_voltaje_min_bateria_respaldo_28d` | Voltaje mínimo de batería interna del GPS. | `0.0 \| 3.98 \| 4.14` V | Mínimo de `Batería Int` en `28d`. | **Relación negativa** (`rho = -0.057`, `p_adj = 0.003`); el GPS descarga su respaldo cuando pierde alimentación principal del vehículo. |
| `mecanica_desgaste_nocturno_por_100km_28d` | Eventos bruscos nocturnos por cada `100 km`. | `0.0 \| 6.03 \| 70.18` ev/100km | `100 * suma(acel + freno + giro nocturno) / km_totales_28d`. | Relación positiva (`rho = +0.054`, `p_adj = 0.0047`). La conducción agresiva nocturna acelera desgaste de frenos y llantas y eleva riesgo de parada o mora. |
| `mecanica_alertas_telemetria_diarias_7d` | Alertas totales diarias del equipo en `7d`. | `0.14 \| 38.7 \| 3778.3` | Promedio diario de eventos en la última semana con señal. | Relación positiva (`IV = 0.031`, `p_adj = 0.016`); picos de eventos concentran excesos y desconexiones previas a incumplimiento. |

---

## 6. Bloque Riesgo compuesto y alerta temprana en mora nueva

Combina el historial financiero con la actividad operativa reciente para separar problemas de caja por baja actividad frente a morosidad recurrente.

| Variable | Definición | Dominio (`min \| med \| max`) | Método de derivación | Relación e interpretación |
| :--- | :--- | :--- | :--- | :--- |
| `riesgo_mora_por_bajo_recorrido` | Mora previa amplificada por bajo kilometraje. | `0.0001 \| 0.0004 \| 0.0907` | `(tasa_atraso_prev + 0.05) / (km_7d + 10)`. | Relación positiva fuerte (`rho = +0.391`, `IV = 1.36`, `KS = 0.51`); separa atrasos con vehículo detenido (falta de producción) frente a atrasos con unidad activa. |
| `riesgo_mora_con_desaceleracion_vehiculo` | Mora previa combinada con caída de ritmo. | `0.0 \| 0.028 \| 1.361` | `(tasa_atraso_prev + 0.05) * max(1.5 - km_7d/(km_28d + 1), 0)`. | Relación positiva fuerte (`rho = +0.380`, `IV = 1.42`, `KS = 0.48`) y **predictor líder en mora nueva** (`IV = 0.191`, `KS = 0.155`). |

![Mapas de calor de riesgo por tramos de negocio](01-eda-correlaciones/graficos_maestro/04_mapa_calor_riesgo_negocio.png)

![Alerta temprana en contratos al día (mora nueva)](01-eda-correlaciones/graficos_maestro/05_barras_alerta_temprana_mora_nueva.png)

![Riesgo según demora de pago, horario y cambio de kilometraje](01-eda-correlaciones/graficos_maestro/07_cuadro_2d_gradiente_ejes.png)

![Distribución conjunta de pago, horario y kilometraje](01-eda-correlaciones/graficos_maestro/07b_espacio_3d_separacion_clases.png)
