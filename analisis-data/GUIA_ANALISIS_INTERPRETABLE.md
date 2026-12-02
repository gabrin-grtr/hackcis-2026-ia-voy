# Guía integral e interpretable del análisis de datos (Compa · Millennium)

Este documento reúne de forma estructurada, modular e intuitiva todo el proceso analítico realizado sobre la cartera de **Millennium / Lizzo**, explicando en lenguaje de negocio qué señales anticipan el atraso de `7` o más días, por qué funcionan, qué se descartó y cómo se traducen en decisiones concretas de cobranza preventiva.

---

## 1. Pregunta de negocio y alcance auditado

> **Pregunta central:** ¿cómo usar la telemetría GPS diaria junto al historial de pagos para anticipar qué contratos caerán en atraso de `7` o más días en las próximas dos semanas, y qué acción concreta debe tomar cobranzas antes del vencimiento?

* **Muestra auditada:** `498` contratos de leasing vehicular, `3,481` cuotas observables y `30,378` días válidos de telemetría GPS.
* **Regla de oro temporal:** toda variable y predicción se calcula usando **únicamente** información previa al vencimiento de cada cuota, sin fuga de datos futuros.
* **Tasa base de atraso grave (`≥ 7` días):** `20.53 %` en el histórico completo y `23.34 %` (`232` atrasos en `994` cuotas) en la ventana de evaluación reciente.

---

## 2. Qué explica y anticipa el atraso (agrupado por relación de negocio)

### Módulo A · Historial y disciplina de pagos
*Detalle técnico en [01_leasing_pagos.md](resultados/01_leasing_pagos.md).*

* **Demora habitual al primer abono (`19.5×` riesgo):** los conductores que pagan a tiempo registran apenas `3.9 %` de atraso grave, mientras que quienes suelen demorar más de `5` días alcanzan `76.1 %`.
* **Cuotas bajo acuerdo fraccionado (`4.2×` riesgo):** las cuotas ya fraccionadas muestran `85.34 %` de atraso grave cuando se activan tarde.
* **Fraccionamiento temprano frente a tardío:** intervenir antes del séptimo día reduce la reincidencia de `55 %` (tardío) a `3 %` (temprano).
* **Irregularidad del día de pago:** no contar con un día fijo de pago (`desviación > 2` días) facilita que otros gastos diarios desplacen la cuota semanal.

### Módulo B · Turnos de trabajo y aprovechamiento de demanda
*Detalle técnico en [02_taxeo_horarios_demanda.md](resultados/02_taxeo_horarios_demanda.md).*

* **Operación en turno de madrugada (`2.0×` riesgo):** operar frecuentemente de madrugada (`22:00–05:59`) duplica el atraso frente al trabajo diurno (`24.4 %` frente a `12.2 %`). En la práctica, el conductor alarga la noche por urgencia cuando no completó su meta del día y acumula fatiga.
* **Baja actividad en feriados (`1.4×` riesgo):** trabajar poco en feriados (`< 80 %` del promedio) eleva el atraso a `30.7 %` frente a `21.2 %` en quienes aprovechan esos picos de demanda.

### Módulo C · Dinámica de recorrido, rutas y territorio
*Detalle técnico en [03_rutas_kilometraje_zonas.md](resultados/03_rutas_kilometraje_zonas.md).*

* **Caída propia de kilometraje (`1.8×` riesgo):** no importa cuántos kilómetros totales recorra una unidad en absoluto, sino **caer más de `20 km/día` frente a su propio promedio** (`31.6 %` de atraso frente a `17.9 %`).
* **Relación en forma de U:** el menor riesgo ocurre cuando el conductor trabaja entre `85 %` y `115 %` de su ritmo mensual habitual; por debajo indica parada o falta de ingresos, y por encima sobreexigencia de última hora.
* **Macrozonas de Lima:** Callao/Oeste (`25.1 %`) y Lima Norte (`23.6 %`) concentran mayor atraso que Lima Centro (`19.8 %`), Sur (`18.5 %`) y Este (`17.1 %`), y cambiar bruscamente de zona habitual en la última semana anticipa fricción de ingresos.

### Módulo D · Salud eléctrica y desgaste del vehículo
*Detalle técnico en [04_mecanica_salud_vehiculo.md](resultados/04_mecanica_salud_vehiculo.md).*

* **Batería principal bajo `10.5 V` (`1.5×` riesgo):** dos o más días con caídas de voltaje suben el atraso de `18.2 %` a `27.4 %`. Una falla eléctrica detiene el vehículo en ruta y corta el ingreso diario antes de que exista mora financiera.
* **Lecturas en `0 V`:** se tratan como falla o desconexión de lectura del equipo para revisión técnica, nunca como evasión automática.

### Módulo E · Alerta temprana en clientes al día y efecto arrastre
*Detalle técnico en [05_riesgo_compuesto_y_mora_nueva.md](resultados/05_riesgo_compuesto_y_mora_nueva.md).*

* **Punto de quiebre (días `4` a `6`):** en los primeros `3` días tras una caída leve, el conductor suele auto-regularizarse; entre el cuarto y sexto día el riesgo se multiplica antes del vencimiento.
* **Caída en víspera (`t-2` y `t-1`):** bajar del `75 %` de actividad justo antes del vencimiento deja poco margen para completar la recaudación semanal sin apoyo.
* **Efecto arrastre entre cuotas:** perder ritmo en la primera semana de noviembre eleva la probabilidad de atraso en la segunda cuota del corte.

---

## 3. Señales descartadas para evitar falsas alarmas
*Detalle técnico en [06_pruebas_descartadas.md](resultados/06_pruebas_descartadas.md).*

* **Frenazos o aceleraciones diurnas y excesos de velocidad generales:** responden al tráfico normal de Lima y no predicen morosidad.
* **Días sueltos de lunes a sábado:** no aportan señal individual estable; solo domingos y feriados muestran diferencia real.
* **Cortes aislados de señal GPS:** por sí solos reflejan zonas sin cobertura móvil o descansos normales, salvo cuando coinciden con caída de voltaje externo.

---

## 4. Capacidad predictiva frente al modelo base (Top 20 %)

El negocio fija un cupo operativo semanal de atención prioritaria del **`20 %`** de la cartera (`199` contactos sobre `994` cuotas evaluadas). Frente al modelo base que usa únicamente historial de pagos:

| Indicador en cupo Top 20 % | Modelo solo pagos | Compa (Pagos + GPS) | Ganancia operativa |
| :--- | :---: | :---: | :--- |
| **Captura total de atrasos** | `67.2 %` (`156/232`) | **`71.1 %` (`165/232`)** | `+9` contratos rescatados por quincena |
| **Efectividad por contacto** | `78.4 %` | **`82.9 %`** | Más de `8` de cada `10` gestiones aciertan |
| **Alertas en falso** | `21.6 %` (`43`) | **`17.1 %` (`34`)** | `-20.9 %` llamadas improductivas |
| **Detección de primer atraso (clientes al día)** | `50.0 %` (`17/34`) | **`67.6 %` (`23/34`)** | `+35.3 %` captura en cartera sana |
| **Acierto en la semana más reciente (S43)** | `83.0 %` | **`89.0 %`** | `+6` aciertos por cada `100` alertas |

---

## 5. Arquitectura modular de scripts y reportes

* `analisis-data/01-eda-correlaciones/`: limpieza inicial, línea base de atraso, variables operativas y correlaciones lineales.
* `analisis-data/02-pruebas-hipotesis/`: contraste formal de hipótesis sobre víspera, turnos, batería y demanda.
* `analisis-data/03-feature-engineering/`: consolidación del dataset maestro por corte temporal.
* `analisis-data/04-entrenamiento-eval/`: entrenamiento comparativo, análisis de Pareto e interacciones para elegir el ensamble productivo.
* `analisis-data/05-evaluacion-bloque2/`: simulación del motor de cobranzas y medición de impacto operativo sobre cupo real.
* `analisis-data/resultados/`: reportes temáticos desacoplados (`01` a `06`) y generadores modulares.
* `src/pipeline_ia/`, `src/motor_cobranza/`, `src/agente_compa/` y `src/api/`: código productivo desacoplado de los experimentos exploratorios.
