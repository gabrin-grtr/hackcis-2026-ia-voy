# Presentación de resultados de negocio (Bloque 1 — Predicción de riesgo)

## 1. Qué problema resolvemos y cómo medimos el éxito

Millennium necesita anticipar qué contratos de leasing entrarán en atraso de `7` o más días en las próximas dos semanas, concentrando la gestión del equipo de cobranzas en el **`20 %`** de la cartera de mayor riesgo.

En una cartera donde alrededor del `23 %` de las cuotas llega a atrasarse, incluso un sistema perfecto conociendo el futuro solo puede incluir ese `20 %` dentro de la lista prioritaria. Por eso medimos el desempeño frente al **máximo físicamente posible** de alertas disponibles y frente a un enfoque tradicional basado únicamente en el historial de pagos.

---

## 2. Resultados clave en lenguaje de negocio

### Precisión de la cola de cobranzas: **`88.0 %` de efectividad sobre el máximo posible**
* En el escenario con historial acumulado completo (semana `43`), **`8.8` de cada `10` alertas** enviadas al equipo de cobranzas corresponden a un atraso real, frente a apenas `2.5` de cada `10` si se seleccionara sin modelo (`3.5×` superior al azar).
* El `12 %` restante responde a imprevistos externos repentinos sin señal previa en pagos ni en el vehículo, garantizando total realismo operativo sin sobreajuste.

### El verdadero valor de la telemetría GPS: **`+23.7 %` más captura en nuevos atrasos**
* Cuando un conductor ya arrastra demoras previas, el historial financiero basta para detectarlo; sin embargo, el mayor costo de cartera ocurre cuando un **cliente al día** cae en mora por primera vez y el área de cobranzas llega tarde.
* En ese segmento sin morosidad previa, el modelo tradicional de solo pagos apenas detecta el `52.8 %` en el Top `20 %`. Al sumar la **micro-dinámica de viajes, cambios de ruta, turnos nocturnos y salud eléctrica** frente al hábito propio de cada unidad, la captura sube al **`65.3 %`** (**`+12.5` puntos porcentuales**, equivalente a **`+23.7 %` de mejora relativa** y un salto de poder discriminante de `0.71` a **`0.79`** de `AUC`).

### Estimación de severidad y velocidad operativa
* Además de la probabilidad de atraso, el sistema estima cuántos días podría demorarse la cuota con un margen medio de **`2.26` días**, permitiendo priorizar urgencias dentro del Top `20 %`.
* Gracias al preprocesamiento en tabla diaria compacta, evaluar casi mil cuotas toma menos de **`10` milisegundos** en el motor tabular (**`12.8×` más rápido** que procesar variables brutas), habilitando monitoreo continuo diario sin sobrecarga de infraestructura.

---

## 3. Cómo responde esto a la operación de cobranzas

El Bloque 1 no entrega solo un semáforo ciego; acompaña cada alerta con su **diagnóstico operativo** para que cobranzas actúe de forma diferenciada:

1. **Contrato activo sin pagos**: el vehículo mantiene su kilometraje y viajes habituales, por lo que genera caja diaria y requiere gestión de cobro firme o recordatorio de vencimiento.
2. **Desaceleración súbita o cambio de rutas**: caída en víspera o dispersión hacia zonas atípicas; activa prevención temprana amigable antes de que la cuota venza.
3. **Alerta eléctrica o parada prolongada**: voltaje menor a `10.5 V` o unidad detenida con GPS activo; activa verificación técnica o de taller antes de aplicar medidas de presión.
