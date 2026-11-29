# 4. Análisis mecánico y salud eléctrica del vehículo

La conducción brusca global (aceleraciones, frenados y giros durante el día) no mostró relación significativa con la mora; sin embargo, el **desgaste nocturno** y la **salud eléctrica** sí arrojaron evidencia sólida.

## Estadística descriptiva e inferencial
Todas las filas de esta tabla comparan cada variable frente al mismo objetivo: atraso de 7 o más días en la cuota (`atraso_7d_o_mas`).

| Variable                                     |    n |   Media |      DE |   Mediana (Al día) |   Mediana (Atraso) |   Spearman frente a atraso >= 7d |   p (MW frente a atraso >= 7d) |
|:---------------------------------------------|-----:|--------:|--------:|-------------------:|-------------------:|---------------------------------:|-------------------------------:|
| `mecanica_voltaje_min_bateria_principal_28d` | 3462 |  10.21  |   2.801 |             11.24  |             11.16  |                          -0.0687 |                       5.31e-05 |
| `mecanica_dias_bateria_baja_28d`             | 3476 |   0.73  |   2.615 |              0     |              0     |                           0.0833 |                       9.04e-07 |
| `mecanica_voltaje_min_bateria_respaldo_28d`  | 3462 |   3.249 |   1.495 |              3.99  |              3.92  |                          -0.0573 |                       0.000742 |
| `mecanica_desgaste_nocturno_por_100km_28d`   | 3476 |   8.44  |   8.349 |              5.865 |              7.002 |                           0.0543 |                       0.00137  |
| `mecanica_alertas_telemetria_diarias_7d`     | 3472 |  77.498 | 211.269 |             39.286 |             35.857 |                          -0.0479 |                       0.00481  |

## Hallazgos clave y causalidad operativa

### Caídas de voltaje en batería principal (`27.4 %` frente a `18.2 %`)
Los vehículos que registraron caídas por debajo de `10.5 V` (`n=703`) alcanzaron `27.4 %` de atraso, frente a `18.2 %` en baterías sanas sobre `12.0 V` (`n=22`).

**Posible causa operativa**: un voltaje bajo obedece a dos escenarios concretos en campo: batería o alternador defectuoso que termina enviando la unidad al taller, o desconexión intencional de la alimentación del rastreador previa al incumplimiento.

![Morosidad según voltaje mínimo de batería](graficos/mecanica_voltaje_bateria.png)

### Desgaste mecánico en horario nocturno
La tasa de eventos bruscos nocturnos por cada `100 km` muestra correlación positiva con el atraso (`rho = +0.054`, `p = 0.0014`).

**Posible causa operativa**: durante el día es normal acelerar o frenar bruscamente para esquivar obstáculos o evitar atascos en el tráfico limeño; en cambio, de noche con vías despejadas, esas maniobras encienden alarmas porque delatan a un conductor agotado con reflejos tardíos, un segundo chofer informal o manejo apresurado por urgencia de ingresos, lo que además acelera el desgaste de frenos, neumáticos y suspensión.

![Morosidad según desgaste nocturno](graficos/mecanica_desgaste_nocturno.png)