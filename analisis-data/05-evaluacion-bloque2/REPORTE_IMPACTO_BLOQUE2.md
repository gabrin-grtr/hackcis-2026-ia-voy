# Impacto del Bloque 2 con datos reales

Evaluación sobre 994 cuotas de las semanas 42 a 43, con las probabilidades fuera de muestra del Bloque 1 y el atraso real observado. Tasa base de atraso de 7 días o más: 23.3%. El reporte se genera con `evaluar_bloque2.py` y solo contiene cifras agregadas.

## Cupo prioritario (20% semanal)

* Compa detecta **164 de 232 atrasos** (70.7%), frente a 156 del modelo de solo pagos.
* De cada 100 contratos que Compa pone en el cupo, **82 efectivamente se atrasaron**.

| Semana | Detectados por Compa | Detectados con solo pagos | Atrasos reales |
| :--- | ---: | ---: | ---: |
| 42 | 75 | 73 | 106 |
| 43 | 89 | 83 | 126 |

## Carril preventivo para clientes al día (10% de los clientes al día por semana)

Los clientes que nunca fallaron casi no entran al cupo, porque lo llenan quienes ya tienen mora. Sin embargo, de ellos salen 34 primeros atrasos en el periodo.

* Solo con el cupo prioritario se detectan **3 de 34** primeros atrasos.
* Con el carril preventivo se detectan **17 de 34** (50%), con unos 28 contactos adicionales por semana.
* Con la misma regla usando solo el historial de pagos se detectarían 12.
* En el carril preventivo, **25%** de los contactos efectivamente iba a atrasarse, frente al 5.7% de los clientes al día en general.

## Tasa real de atraso por gestión recomendada

| Gestión | Contratos | Atraso real |
| :--- | ---: | ---: |
| Verificar taller o siniestro | 84 | 80% |
| Cobranza firme | 74 | 78% |
| Seguimiento de acuerdo | 46 | 72% |
| Apoyo preventivo | 25 | 24% |
| Revisión técnica | 22 | 59% |
| Recordatorio amable | 4 | 25% |

## Señales calibradas con estos datos

* **Batería baja 2 o más días:** se asocia a más atraso, sobre todo en clientes al día. Se mantiene.
* **Irregularidad en el día de pago:** la señal preventiva más fuerte. Respalda la medida de día fijo de pago.
* **Voltaje en 0:** no es una batería mala sino un equipo sin lecturas; se trata como alerta técnica.
* **Firma de evasión de señal y variabilidad del kilometraje:** no mostraron relación con el atraso y quedaron desactivadas en `reglas_cobranza.json`.

## Límites

* Son cinco semanas de un solo periodo; las cifras deben confirmarse con más semanas y con el piloto propuesto.
* El efecto de las acciones de cobranza no se puede medir con datos históricos: requiere el piloto con grupo de comparación.
