# 3. Análisis de automovilidad, rutas y macro-zonas

El nivel absoluto de kilómetros semanales aislado no distinguió el atraso en nuestras pruebas; lo determinante resultó ser la **variación respecto al propio hábito** y el **cambio de zonas**.

## Estadística descriptiva e inferencial
Todas las filas de esta tabla comparan cada variable frente al mismo objetivo: atraso de 7 o más días en la cuota (`atraso_7d_o_mas`).

| Variable                                  |    n |   Media |     DE |   Mediana (Al día) |   Mediana (Atraso) |   Spearman frente a atraso >= 7d |   p (MW frente a atraso >= 7d) |
|:------------------------------------------|-----:|--------:|-------:|-------------------:|-------------------:|---------------------------------:|-------------------------------:|
| `ruta_diferencia_km_ultima_semana_vs_mes` | 3457 |  -0.026 | 25.766 |              0     |             -1.381 |                          -0.0613 |                       0.000314 |
| `ruta_ritmo_km_semanal_frente_a_mes`      | 3457 |   0.995 |  0.306 |              0.994 |              0.98  |                          -0.0554 |                       0.00112  |
| `ruta_tendencia_diaria_km_28d`            | 3463 |   0.094 |  4.642 |              0     |             -0.35  |                          -0.0692 |                       4.62e-05 |
| `ruta_variacion_movimiento_7d_vs_28d`     | 3471 |   0     |  0.06  |              0     |             -0.002 |                          -0.0642 |                       0.000157 |
| `ruta_variabilidad_diaria_km_28d`         | 3463 |  54.069 | 21.532 |             52.501 |             55.176 |                           0.0674 |                       7.39e-05 |
| `ruta_cambio_zonas_ultima_semana`         | 3476 |   0.084 |  0.067 |              0.069 |              0.077 |                           0.076  |                       7.39e-06 |
| `ruta_tiempo_zona_lima_norte_28d`         | 3476 |   0.156 |  0.246 |              0.026 |              0.049 |                           0.0736 |                       1.45e-05 |
| `ruta_tiempo_zona_lima_centro_28d`        | 3476 |   0.399 |  0.256 |              0.368 |              0.346 |                          -0.0565 |                       0.000873 |
| `ruta_tiempo_zona_callao_oeste_28d`       | 3476 |   0.193 |  0.246 |              0.075 |              0.091 |                           0.0421 |                       0.0131   |

## Hallazgos clave y causalidad operativa

### Desaceleración semanal frente al hábito mensual (`31.6 %` frente a `17.9 %`)
Cuando una unidad cae más de `20 km/día` respecto a su promedio mensual (`n=526`), la tasa de atraso sube a `31.6 %`, frente a `17.9 %` cuando mantiene estabilidad (`n=2409`).

**Posible causa operativa**: una caída brusca respecto al patrón propio indica días inactivos por avería menor, trámites, descanso prolongado o desconexión temporal del aplicativo, reduciendo directamente los ingresos de la semana.

![Morosidad según diferencia semanal de kilómetros](graficos/rutas_diferencia_km.png)

### Tendencia diaria de kilómetros en el mes
Una pendiente negativa sostenida (`< -2 km/día`) a lo largo de las últimas cuatro semanas precede a un mayor porcentaje de atraso.

**Posible causa operativa**: a diferencia de un descanso puntual de un día, una caída progresiva refleja pérdida paulatina de horas trabajadas o desgaste acumulativo que termina impactando el pago.

![Morosidad según tendencia diaria de kilómetros](graficos/rutas_tendencia_km.png)

### Macro-zonas y estabilidad geográfica (`chi2 = 14.05`, `p = 0.0153`)
La operación concentrada en Callao/Oeste (`25.1 %`) y Lima Norte (`23.6 %`) presenta mayor morosidad que Lima Centro (`19.8 %`), Sur (`18.5 %`) y Este (`17.1 %`). Asimismo, alterar bruscamente las zonas habituales en la última semana se asocia con mayor atraso (`rho = +0.076`).

**Posible causa operativa**: en Lima Centro existe mayor densidad de viajes cortos y demanda constante con mejor rentabilidad por kilómetro, mientras que en zonas periféricas hay más retornos vacíos. Asimismo, cambiar bruscamente de zona de trabajo refleja a un conductor desesperado por encontrar un mejor foco de clientela, abandonando sus rutas conocidas y gastando más combustible con menor retorno.

![Morosidad según macro-zona dominante](graficos/rutas_macrozonas.png)

![Morosidad según cambio de zonas](graficos/rutas_cambio_zonas.png)