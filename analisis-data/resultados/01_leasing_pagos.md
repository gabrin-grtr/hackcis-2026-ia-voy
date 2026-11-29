# 1. Análisis de comportamiento financiero y leasing

Sobre `3481` cuotas observables (`498` contratos), la tasa base de atraso de 7 o más días es de **`20.86 %`** (`817` atrasos sobre `3979` cuotas desde la semana `36`).

## Estadística descriptiva e inferencial
Todas las filas de esta tabla comparan cada variable frente al mismo objetivo: atraso de 7 o más días en la cuota (`atraso_7d_o_mas`).

| Variable                                |    n |   Media |     DE |   Mediana (Al día) |   Mediana (Atraso) |   Spearman frente a atraso >= 7d |   p (MW frente a atraso >= 7d) |
|:----------------------------------------|-----:|--------:|-------:|-------------------:|-------------------:|---------------------------------:|-------------------------------:|
| `leasing_demora_media_primer_pago_dias` | 3400 |   1.936 |  3.35  |                0.2 |              6.225 |                           0.5199 |                      8.22e-202 |
| `leasing_tasa_incumplimiento_previo`    | 3481 |   0.116 |  0.225 |                0   |              0.333 |                           0.5185 |                      1.69e-205 |
| `leasing_irregularidad_dias_pago`       | 2893 |   1.173 |  1.221 |                0.5 |              1.829 |                           0.3489 |                      1.5e-78   |
| `leasing_atrasos_ultimas_2_cuotas`      | 3481 |   0.167 |  0.373 |                0   |              1     |                           0.5083 |                      1.63e-197 |
| `leasing_cuotas_fraccionadas_recientes` | 3481 |   0.116 |  0.349 |                0   |              0     |                           0.12   |                      1.48e-12  |
| `leasing_numero_cuota_contrato`         | 3481 |  58.647 | 48.141 |               42   |             54     |                           0.1347 |                      1.92e-15  |

## Hallazgos clave y causalidad operativa

### Demora habitual al primer abono (`3.9 %` frente a `76.1 %`)
Los contratos que abonan puntualmente o por adelantado (`<= 0` días, `n=1351`) registran apenas `3.9 %` de atraso grave, mientras que quienes promedian más de `5` días de demora (`n=539`) superan el `76.1 %`.

**Posible causa operativa**: cuando el conductor posterga el primer abono más allá de mitad de semana, suele usar ese efectivo para cubrir urgencias familiares o gastos diarios esperando recuperarlo luego; al acumularse el saldo con combustible y alimentación, pierde margen para completar la cuota antes del séptimo día.

![Morosidad según demora al primer pago](graficos/leasing_demora_primer_pago.png)

### Acuerdos de pago fraccionado (`85.34 %` de atraso)
En la historia observable, las cuotas bajo acuerdo fraccionado concentran una reincidencia muy superior al promedio de la flota.

**Posible causa operativa**: el fraccionamiento suele otorgarse por buena voluntad cuando el flujo de caja ya está comprometido; al dividir la deuda mientras sigue corriendo la cuota siguiente, el conductor entra en un efecto bola de nieve que cruza el umbral de `7` días.

![Morosidad según acuerdos fraccionados](graficos/leasing_fraccionadas.png)

### Irregularidad en los días de pago
Los contratos con alta dispersión en el día de su primer abono (`> 2.0` días de desviación) duplican su morosidad frente a quienes pagan siempre en un mismo día.

**Posible causa operativa**: la falta de una rutina fija de abono refleja ingresos volátiles o ausencia de separación diaria de caja; el conductor gasta primero en necesidades del día y deja la cuota expuesta a cualquier jornada mala.

![Morosidad según irregularidad en días de pago](graficos/leasing_irregularidad_pago.png)