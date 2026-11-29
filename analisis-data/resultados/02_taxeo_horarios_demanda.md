# 2. Análisis de taxeo, turnos horarios y demanda

En los `30184` días válidos con telemetría activa, el promedio diario de operación muestra una mediana de `132.0 km/día` y una velocidad media de `12.9 km/h`.

## Estadística descriptiva e inferencial
Todas las filas de esta tabla comparan cada variable frente al mismo objetivo: atraso de 7 o más días en la cuota (`atraso_7d_o_mas`).

| Variable                                   |    n |   Media |     DE |   Mediana (Al día) |   Mediana (Atraso) |   Spearman frente a atraso >= 7d |   p (MW frente a atraso >= 7d) |
|:-------------------------------------------|-----:|--------:|-------:|-------------------:|-------------------:|---------------------------------:|-------------------------------:|
| `taxeo_predominio_madrugada_sobre_dia_28d` | 3476 |   0.482 |  0.366 |              0.38  |              0.468 |                           0.1286 |                       3.41e-14 |
| `taxeo_porcentaje_manejo_madrugada_28d`    | 3476 |   0.227 |  0.102 |              0.21  |              0.244 |                           0.1313 |                       1.01e-14 |
| `taxeo_porcentaje_turno_manana_28d`        | 3476 |   0.251 |  0.096 |              0.253 |              0.236 |                          -0.0821 |                       1.31e-06 |
| `taxeo_porcentaje_turno_tarde_28d`         | 3476 |   0.31  |  0.074 |              0.314 |              0.301 |                          -0.0742 |                       1.22e-05 |
| `taxeo_aprovechamiento_feriados_28d`       | 1168 |   1.053 |  0.488 |              1.052 |              1.01  |                          -0.0812 |                       0.00553  |
| `taxeo_impulso_kilometraje_vispera_cuota`  | 3454 |   0.979 |  0.558 |              0.977 |              0.938 |                          -0.0433 |                       0.0109   |
| `taxeo_recorrido_medio_domingos_28d`       | 3459 | 147.678 | 88.605 |            142.667 |            157.417 |                           0.0581 |                       0.000633 |
| `taxeo_porcentaje_trafico_lento_28d`       | 3476 |   0.378 |  0.115 |              0.353 |              0.343 |                          -0.05   |                       0.00322  |

## Hallazgos clave y causalidad operativa

### Turno madrugada frente a turnos de mañana y tarde (`24.4 %` frente a `12.2 %`)
Las unidades con más de `30 %` de su actividad en madrugada (`n=790`) presentan `24.4 %` de atraso, frente a `12.2 %` en quienes operan `<= 15 %` de madrugada (`n=892`). Por el contrario, los turnos de mañana (`rho = -0.082`) y tarde (`rho = -0.074`) muestran un efecto protector.

**Posible causa operativa**: el trabajo diurno captura demanda regular con menor desgaste físico. Desplazarse hacia la madrugada suele ocurrir cuando el conductor no alcanzó su meta del día y extiende su jornada hasta tarde por urgencia de ingresos, o cuando cede el vehículo a un segundo turno informal, acumulando fatiga que reduce su rendimiento posterior.

![Manejo en madrugada según estado de pago](graficos/taxeo_madrugada_distribucion.png)

![Manejo en turno mañana según estado de pago](graficos/taxeo_manana_distribucion.png)

![Manejo en turno tarde según estado de pago](graficos/taxeo_tarde_distribucion.png)

### Recorrido en días domingo
Superar `180 km` promedio en domingos muestra un ligero aumento de morosidad frente a jornadas dominicales moderadas.

**Posible causa operativa**: trabajar intensamente el domingo suele ser un esfuerzo de cierre semanal para completar la cuota cuando entre lunes y sábado no se alcanzó la meta.

![Morosidad según recorrido en domingos](graficos/taxeo_domingos_km.png)

### Aprovechamiento en feriados y víspera de cuota (`30.7 %` frente a `21.2 %`)
Quienes redujeron su kilometraje por debajo del `80 %` en feriados y fechas clave (`n=254`) tuvieron `30.7 %` de atraso, frente a `21.2 %` entre quienes superaron el `120 %` (`n=340`).

**Posible causa operativa**: los feriados concentran alta demanda en aplicativos; priorizar descansos o evitar zonas congestionadas en esas fechas deja al conductor sin el excedente de caja que suele compensar los días lentos de la semana.

![Morosidad según actividad en feriados](graficos/taxeo_feriados_tramos.png)

![Morosidad según actividad en víspera](graficos/taxeo_vispera_tramos.png)