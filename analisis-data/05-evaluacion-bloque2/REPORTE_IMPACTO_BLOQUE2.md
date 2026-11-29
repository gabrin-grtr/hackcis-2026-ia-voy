# Impacto del Bloque 2 con datos reales

Evaluación sobre 2,486 cuotas de las semanas 39 a 43, con las probabilidades fuera de muestra del Bloque 1 y el atraso real observado. Tasa base de atraso de 7 días o más: 22.1%. El reporte se genera con `evaluar_bloque2.py` y solo contiene cifras agregadas.

## Cupo prioritario (20% semanal)

* Compa detecta **378 de 550 atrasos** (68.7%), frente a 371 del modelo de solo pagos.
* De cada 100 contratos que Compa pone en el cupo, **76 efectivamente se atrasaron**.

| Semana | Detectados por Compa | Detectados con solo pagos | Atrasos reales |
| :--- | ---: | ---: | ---: |
| 39 | 73 | 73 | 105 |
| 40 | 68 | 68 | 101 |
| 41 | 73 | 72 | 112 |
| 42 | 75 | 73 | 106 |
| 43 | 89 | 85 | 126 |

## Carril preventivo para clientes al día (10% de los clientes al día por semana)

Los clientes que nunca fallaron casi no entran al cupo, porque lo llenan quienes ya tienen mora. Sin embargo, de ellos salen 113 primeros atrasos en el periodo.

* Solo con el cupo prioritario se detectan **16 de 113** primeros atrasos.
* Con el carril preventivo se detectan **53 de 113** (47%), con unos 25 contactos adicionales por semana.
* Con la misma regla usando solo el historial de pagos se detectarían 41.
* En el carril preventivo, **30%** de los contactos efectivamente iba a atrasarse, frente al 6.9% de los clientes al día en general.

## Tasa real de atraso por gestión recomendada

| Gestión | Contratos | Atraso real |
| :--- | ---: | ---: |
| Verificar taller o siniestro | 200 | 74% |
| Cobranza firme | 170 | 82% |
| Seguimiento de acuerdo | 126 | 59% |
| Revisión técnica | 63 | 57% |
| Apoyo preventivo | 51 | 29% |
| Recordatorio amable | 14 | 29% |

## Señales calibradas con estos datos

* **Batería baja 2 o más días:** se asocia a más atraso, sobre todo en clientes al día. Se mantiene.
* **Irregularidad en el día de pago:** la señal preventiva más fuerte. Respalda la medida de día fijo de pago.
* **Voltaje en 0:** no es una batería mala sino un equipo sin lecturas; se trata como alerta técnica.
* **Firma de evasión de señal y variabilidad del kilometraje:** no mostraron relación con el atraso y quedaron desactivadas en `reglas_cobranza.json`.

## Límites

* Son cinco semanas de un solo periodo; las cifras deben confirmarse con más semanas y con el piloto propuesto.
* El efecto de las acciones de cobranza no se puede medir con datos históricos: requiere el piloto con grupo de comparación.
