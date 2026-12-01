# Objetivos, pregunta principal y entregables (Millennium · Hack[CIS] UNI 2026)

## 1. Pregunta principal del negocio

> «¿Cómo podemos usar la telemetría GPS para anticipar qué contratos pasarán a tener 7 o más días de atraso en las próximas dos semanas, y qué debería hacer cobranzas con cada caso?»

La hipótesis central sostiene que el patrón de uso del vehículo cambia antes de que el conductor deje de pagar su cuota. Esta hipótesis debe **comprobarse o refutarse empíricamente con datos**, combinando la telemetría GPS con el historial de pagos.

---

## 2. Enfoque por etapas: fase puramente analítica primero

Antes de iniciar cualquier desarrollo de aplicación (*backend*, *frontend* o inferencia en producción), el proyecto se centrará exclusivamente en la **etapa analítica**:

1. **Estudio estadístico exhaustivo (`analisis-data/01-eda-correlaciones/`)**: distribuciones, varianzas, asimetrías, correlaciones lineales y relaciones no lineales entre señales GPS, historial de pagos y atrasos.
2. **Pruebas de hipótesis (`analisis-data/02-pruebas-hipotesis/`)**: contraste formal para verificar si las variaciones de uso vehicular preceden al incumplimiento de pago.
3. **Ingeniería de señales y modelado (`analisis-data/03-feature-engineering/` y `04-entrenamiento-eval/`)**: construcción de variables explicables en lenguaje de negocio y evaluación comparativa frente a un modelo *baseline* de solo pagos.

---

## 3. Entregables exigidos por el reto (actualizado al `30` de noviembre)

| Prioridad | Entregable | Detalle y criterio de aceptación |
| :--- | :--- | :--- |
| **Obligatorio** | Entregable 1: `predicciones_contrato.csv` | Se mantiene con la regla original: predicción por contrato (`id_contrato`, `fecha_corte`, probabilidad de $\ge 7$ días de atraso del `2` al `15` de noviembre) generada **únicamente con datos hasta el `1` de noviembre de `2026`**. El repositorio debe permitir reproducirlo así. |
| **Obligatorio** | Entregable 2: `predicciones_cuota.csv` | Predicción por **cuota individual** sobre las `702` cuotas de la plantilla adjunta (dos cuotas por cliente con vencimiento del `2` al `15` de noviembre). Puede incorporar la semana adicional de GPS hasta el `8` de noviembre. Cuenta como atrasada si se paga con $\ge 7$ días de atraso o sigue impaga al `30` de noviembre. Excluye contratos que al `1` de noviembre tenían al menos una cuota con fecha esperada hasta el `25` de octubre sin completar (incluidas las marcadas como `Refinanciada`). |
| **Obligatorio** | Sustento en presentación | Explicar en la presentación si la nueva semana de GPS y el cambio de regla llevaron a ajustar la lógica del modelo o no, y por qué. |
| **Recomendado** | Motivo y acción de cobranza | Por cada contrato o cuota en alerta: motivo claro y acción operativa recomendada para el equipo de cobranzas. |
| **Recomendado** | Explicación en lenguaje de negocio | Traducción comprensible de las señales o perfiles usados, sin requerir interpretación técnica. |
| **Bonus** | Hallazgo operativo de alto valor | Descubrimiento en los datos capaz de transformar la forma de operar el leasing en Millennium. |

---

## 4. Criterios de evaluación (rúbrica)

1. **Anticipación de atrasos (métrica principal)**: `Recall@20%` sobre las `702` cuotas evaluadas en `predicciones_cuota.csv` (proporción de los atrasos reales capturada dentro del `20 %` marcado con mayor riesgo), manteniendo además el criterio original sobre `predicciones_contrato.csv`.
2. **Mejora sobre *baseline***: demostrar ganancia cuantificable frente a un modelo que utilice únicamente historial de pagos.
3. **Utilidad real para cobranzas**: toda alerta, motivo y acción debe entenderse y ejecutarse sin asistencia técnica. Un agrupamiento (*clustering*) o tablero meramente descriptivo del pasado no resuelve el reto.
