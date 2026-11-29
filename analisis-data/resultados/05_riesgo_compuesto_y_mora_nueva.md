# 5. Riesgo compuesto y alerta temprana en contratos al día

Al aislar exclusivamente los `2543` casos de contratos que venían sin atrasos previos (`tasa base de primer atraso = 9.28 %`), el historial financiero no ofrece diferenciación; en ese escenario, las señales GPS muestran su mayor valor operativo.

## Estadística descriptiva en contratos al día
Todas las filas de esta tabla comparan cada variable frente al mismo objetivo en clientes sin atrasos previos: primer atraso de 7 o más días (`atraso_7d_o_mas`).

| Variable                                  |    n |   Media |    DE |   Mediana (Al día) |   Mediana (Atraso) |   Spearman frente a atraso >= 7d |   p (MW frente a atraso >= 7d) |
|:------------------------------------------|-----:|--------:|------:|-------------------:|-------------------:|---------------------------------:|-------------------------------:|
| `riesgo_mora_con_desaceleracion_vehiculo` | 2529 |   0.026 | 0.011 |              0.025 |              0.026 |                           0.0732 |                       0.000235 |
| `taxeo_impulso_kilometraje_vispera_cuota` | 2525 |   0.966 | 0.486 |              0.977 |              0.893 |                          -0.073  |                       0.000244 |
| `mecanica_dias_bateria_baja_28d`          | 2539 |   0.618 | 2.305 |              0     |              0     |                           0.0636 |                       0.00135  |

## Hallazgos clave y causalidad operativa

### Relación en forma de U entre puntualidad y ritmo semanal de kilómetros
En el cruce de demora de pago y ritmo de kilómetros, el menor riesgo se concentra en el **ritmo normal** (`85 %` a `115 %` del hábito mensual). Tanto caer por debajo del `85 %` como sobreexigirse por encima del `115 %` incrementa la probabilidad de atraso.

**Posible causa operativa**: quien baja su ritmo sufre falta de producción o unidad en taller; quien dispara su kilometraje por encima del `115 %` retrata al conductor que se sobreexige en jornadas extendidas para rescatar su semana financiera o cubrir un imprevisto familiar, aunque muchas veces no alcance.

![Mapa de riesgo combinado de pago y ritmo](graficos/riesgo_compuesto_pago_ritmo.png)

### Alerta temprana por caída en víspera (`12.5 %` frente a `8.3 %`)
En clientes al día, bajar del `75 %` de actividad en los dos días previos a la cuota (`n=655`) eleva el primer atraso a `12.5 %`, frente a `8.3 %` en ritmo habitual (`n=1214`).

**Posible causa operativa**: los últimos dos días antes del vencimiento son decisivos para cerrar el monto semanal; frenar justo en esa ventana indica un imprevisto mecánico o personal de último momento, o que el conductor ya dio por perdida la cuota de la semana.

![Mora nueva según actividad en víspera](graficos/mora_nueva_vispera.png)

### Alerta temprana por fallas de batería (`13.0 %` frente a `8.4 %`)
Registrar `3` o más días con batería bajo `10.5 V` en el último mes (`n=169`) duplica casi el primer atraso (`13.0 %` frente a `8.4 %` con `0` días, `n=2082`).

**Posible causa operativa**: las fallas eléctricas reiteradas anticipan detenciones inesperadas en taller o desconexiones preventivas del equipo antes de entrar en mora.

![Mora nueva según días con batería baja](graficos/mora_nueva_bateria.png)