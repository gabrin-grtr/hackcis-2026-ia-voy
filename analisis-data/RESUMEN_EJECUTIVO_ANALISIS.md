# Resumen ejecutivo de análisis de datos (Millennium)

Este documento resume los hallazgos comprobados sobre `498` contratos de leasing vehicular (`3,481` cuotas observables entre septiembre y octubre de 2026) y `30,378` días de telemetría GPS válida, respetando siempre el corte temporal previo al vencimiento de cada cuota.

---

## 1. Panorama general del atraso

* **Tasa base de la flota**: `20.53 %` de las cuotas caen en atraso de `7` o más días (`343` casos de mora nueva y `474` de mora recurrente).
* **Foco crítico en fraccionamientos**: las cuotas bajo acuerdo de pago fraccionado alcanzan **`85.34 %`** de atraso grave, frente a quienes pagan en un solo abono.

---

## 2. Qué explica y anticipa el atraso (resultados clave)

### A. Historial de pagos (el ancla principal)
* **Demora al primer abono**: los conductores puntuales (`<= 0` días de demora) registran apenas **`3.9 %`** de atraso grave; quienes promedian más de `5` días de demora suben a **`76.1 %`**.
* **Irregularidad semanal**: no tener un día fijo de pago (`desviación > 2` días) eleva la probabilidad de incumplir porque otros gastos diarios desplazan la cuota.

### B. Turnos de taxeo y fechas de demanda
* **Efecto del horario**: trabajar de **madrugada (`22:00–05:59`)** aumenta el riesgo (`> 30 %` de operación nocturna eleva el atraso frente a `<= 15 %`), mientras que los turnos de **mañana (`rho = -0.082`)** y **tarde (`rho = -0.074`)** protegen el cumplimiento gracias a viajes regulares y menor fatiga. Extender la jornada hasta la madrugada suele ocurrir cuando el conductor no alcanzó su meta del día y busca rescatar ingresos por urgencia.
* **Feriados y fechas clave**: quienes trabajan por debajo del `80 %` de su promedio en feriados caen más en mora que quienes aprovechan esos picos de demanda (`> 120 %`).

### C. Automovilidad, rutas y zonas de Lima
* **Importa el cambio propio, no el kilometraje absoluto**: el nivel suelto de kilómetros diarios no predice atrasos, pero **caer más de `20 km/día` frente al promedio mensual propio** eleva el riesgo de mora.
* **Efecto en forma de U**: el menor riesgo ocurre cuando la unidad mantiene su ritmo habitual (`85 %` a `115 %` de su promedio mensual). Bajar de `85 %` refleja falta de producción o vehículo detenido, mientras que superar el `115 %` refleja sobreexigencia de última hora para juntar la cuota.
* **Zonas de operación**: Callao/Oeste (`25.1 %`) y Lima Norte (`23.6 %`) registran mayor morosidad que Lima Centro (`19.8 %`), Sur (`18.5 %`) y Este (`17.1 %`). Además, cambiar bruscamente de zonas habituales en la última semana anticipa mayor riesgo (`rho = +0.076`), lo cual refleja a un conductor desesperado por encontrar un mejor foco de clientela que abandona sus rutas conocidas y termina gastando más combustible con menor retorno.

### D. Mecánica y salud eléctrica del vehículo
* **Caídas de batería principal**: unidades con voltajes menores a `10.5 V` alcanzan **`27.4 %`** de atraso frente a **`18.2 %`** en baterías sanas (`> 12.0 V`), reflejando fallas eléctricas que llevan al taller o desconexiones previas al impago.
* **Desgaste nocturno**: durante el día, acelerar o frenar brusco es normal para esquivar obstáculos y evitar atascos en el tráfico limeño; sin embargo, **de noche con las vías despejadas**, esas mismas maniobras encienden alarmas porque delatan a un conductor agotado, un chofer informal o manejo apresurado que desgasta el vehículo (`rho = +0.054`).

---

## 3. Alerta temprana en contratos al día (valor puro del GPS)

Cuando un contrato viene sin atrasos previos (`2,543` cuotas, tasa de primer atraso de `9.28 %`), el Excel financiero todavía marca cero riesgo. En ese grupo, tres señales operativas detectan el primer incumplimiento:

1. **Caída en la víspera de la cuota (`t-2` y `t-1`)**: bajar del `75 %` de kilometraje justo antes de vencer la cuota impide completar la recaudación semanal a tiempo.
2. **Desaceleración de la última semana frente al mes**: perder ritmo reciente combinado con señales tempranas de flujo de caja.
3. **Batería baja reiterada (`3+` días bajo `10.5 V`)**: casi duplica la probabilidad de primer atraso frente a unidades sin caídas de voltaje.

---

## 4. Qué se descartó (para no perder tiempo en el modelo)

* **Conducción brusca diurna y excesos de velocidad generales**: reflejan el tráfico normal de la ciudad y no morosidad.
* **Días de la semana sueltos (lunes a sábado)**: no aportan señal individual significativa; solo los domingos y los feriados agrupados mostraron diferencia real.
* **Cortes de señal GPS aislados (`tiempo ciego`) y rachas cortas de descanso**: por sí solos responden a cobertura móvil o descansos normales, salvo cuando coinciden con caída de batería externa.

---

## 5. Capacidad de detección frente al máximo posible (Top 20 %)

Cuando evaluamos las últimas semanas observables (`23.34 %` de atrasos reales, es decir, `232` casos en `994` cuotas), el criterio del negocio nos permite enviar alertas solo al **`20 %`** de la cartera (`199` contratos). Incluso un sistema perfecto conociendo el futuro solo podría incluir `199` de los `232` casos en esa lista (`85.78 %` de techo máximo teórico).

Medido frente a ese **máximo posible**, nuestro clasificador estadístico simple (relaciones no lineales sobre `15` variables de pagos y GPS) logra:
* **`80.90 %` de efectividad sobre el máximo posible** (`161` atrasos reales detectados dentro de `199` alertas, más de `3.4` veces mejor que elegir al azar `23.34 %`).
* **`8` de cada `10` alertas** enviadas al equipo de cobranzas corresponden a un contrato que efectivamente caerá en atraso.
* En contratos que venían al día sin morosidad previa, las señales GPS elevan la detección a **`50.00 %`** en el Top `20 %` (frente a `41.18 %` usando solo pagos).

---

## 6. Detalle completo por dominio

Para revisar las tablas estadísticas completas, umbrales y gráficas individuales de cada tema, consultar la carpeta `analisis-data/resultados/`:

* [01_leasing_pagos.md](resultados/01_leasing_pagos.md)
* [02_taxeo_horarios_demanda.md](resultados/02_taxeo_horarios_demanda.md)
* [03_rutas_kilometraje_zonas.md](resultados/03_rutas_kilometraje_zonas.md)
* [04_mecanica_salud_vehiculo.md](resultados/04_mecanica_salud_vehiculo.md)
* [05_riesgo_compuesto_y_mora_nueva.md](resultados/05_riesgo_compuesto_y_mora_nueva.md)
* [06_pruebas_descartadas.md](resultados/06_pruebas_descartadas.md)
