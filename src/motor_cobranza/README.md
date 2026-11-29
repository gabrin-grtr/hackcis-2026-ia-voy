# Bloque 2: motor de gestión de cobranzas y agente Compa

El Bloque 2 recibe las probabilidades y señales del Bloque 1 y decide, para cada cuota en alerta, por qué está en riesgo, qué acción tomar, por qué canal, quién la ejecuta y cuándo contactar al conductor. Encima del motor trabaja Compa, un agente de IA que asiste al analista de cobranzas.

## Cómo se decide cada caso

1. **Cupo prioritario.** Se recalcula el percentil semanal de riesgo y se marca el cupo (20 % por defecto) y el tramo crítico (10 %).
2. **Diagnóstico.** Las señales se traducen en motivos de negocio y en dos ejes:
   * **Capacidad de pago** (GPS): caída de actividad frente a su propio ritmo, poca actividad en la víspera del vencimiento o batería con fallas.
   * **Voluntad de pago** (historial): cuota previa impaga, atrasos recientes o demora habitual al pagar.
3. **Máquina de estados.** Sigue el diseño referencial del documento `06`:

| Estado | Cuándo | Acción |
| :--- | :--- | :--- |
| `CUBIERTA_SIN_GESTION` | La cuota ya está cubierta | No contactar |
| `REFINANCIADA_EN_SEGUIMIENTO` | Cuota refinanciada | Seguimiento sin tratarla como impaga |
| `OPERACION_NORMAL` | Fuera del cupo | Sin gestión |
| `ALERTA_TECNICA_O_EVASION` | Firma de evasión de señal | Revisión técnica antes de cobrar |
| `SEGUIMIENTO_ACUERDO_FRACCIONADO` | Acuerdo de pago parcial | Confirmar próximo abono |
| `PREVENCION_TEMPRANA` | Al día, sin caída de actividad | Recordatorio amable |
| `APOYO_PREVENTIVO` | Al día, pero bajó su actividad | Llamada para reprogramar antes del atraso |
| `VERIFICACION_OPERATIVA_TALLER` | Con mora previa y actividad caída | Confirmar taller o siniestro |
| `COBRANZA_ACTIVA_PRIORITARIA` | Con mora previa y vehículo produciendo | Gestión firme |
| `ESCALAMIENTO_EJECUCION` | Crítico, impaga previa y atrasos reiterados | Supervisor, siempre con revisión humana |

4. **Momento de contacto.** Se sugiere el día según el vencimiento y la franja fuera del turno principal del conductor.
5. **Mensaje.** Borrador de WhatsApp con trato simple. Nunca se envía sin aprobación del analista.

## Prevención: que no lleguen a la mora

Además del estado de gestión, cada cuota recibe medidas preventivas que atacan la causa del riesgo. Cada una sale de un hallazgo del análisis del Bloque 1 y se configura en la sección `prevencion` de `reglas_cobranza.json`:

| Medida | Cuándo se sugiere | Respaldo |
| :--- | :--- | :--- |
| Taller preventivo | Batería con caídas de voltaje | Con batería bajo 10.5 V el atraso grave sube de 18.2 % a 27.4 % |
| Acompañamiento de inicio | Primeras cuotas del contrato | Demorar más de 5 días el primer abono lleva a 76.1 % de atraso grave |
| Día fijo de pago | Pagos irregulares o demora habitual | La irregularidad en el día de pago eleva el incumplimiento |
| Cuota flexible | Kilometraje diario muy irregular | Hipótesis por validar |
| Reprogramar antes | Caída de actividad o poca actividad en la víspera | Caer más de 20 km/día frente al promedio propio eleva el riesgo |
| Días de alta demanda | Trabaja poco en feriados | Trabajar menos del 80 % del promedio en feriados se asocia a más mora |

El día fijo sugerido es el siguiente al de mayor kilometraje promedio del vehículo, cuando ya cobró. Las medidas son hipótesis: la propuesta es validarlas con un piloto de 4 semanas que compare un grupo con las medidas de Compa contra otro con la gestión actual.

## Reglas parametrizadas

Umbrales, cupo, acciones, canales y textos viven en `reglas_cobranza.json`. Para incorporar el cambio de regla de negocio del evento basta con editar ese archivo; el Bloque 1 no se toca. Si una columna de señal no existe en la entrada, esa regla simplemente no se evalúa.

## Uso

```bash
# Con la salida real del Bloque 1, solo las semanas de evaluación
python -m src.motor_cobranza.ejecutar --entrada data/processed/bloque1_salidas_completas.csv --semanas 45 46

# Con datos sintéticos
python -m src.motor_cobranza.ejecutar --demo

# Abrir el panel web de Compa
streamlit run src/panel_compa/app.py

# Conversar con Compa en la terminal
python -m src.agente_compa.chat --entrada data/processed/bloque1_salidas_completas.csv --semanas 45 46

# Pruebas
python -m pytest -q tests
```

La salida se guarda en `data/processed/bloque2_gestion_cobranza.csv`, ordenada por prioridad de atención.

## Web de Compa (React)

La versión principal para el demo está en `web/` (React, Vite, Tailwind y Motion), conectada a la API `src/api/servidor.py`. Las instrucciones están en `web/README.md`.

## Panel web rápido (Streamlit)

`src/panel_compa/app.py` es la consola del analista. Tiene tres pestañas:

* **Cola del día:** contratos del cupo en orden de atención. Al elegir uno se ve su ficha: probabilidad, cuadro de capacidad y voluntad de pago, motivos, acción, canal, responsable, momento de contacto y el mensaje de WhatsApp para ajustar y aprobar.
* **Conversar con Compa:** chat con el agente, con preguntas sugeridas.
* **Simular reglas:** cambia el cupo, el tramo crítico o el umbral de batería y compara la cola antes y después, sin tocar el archivo de reglas.

Por defecto muestra datos de demostración; desde la barra lateral se carga la salida real del Bloque 1.

## Agente Compa

Compa usa un modelo de lenguaje con herramientas que leen la cartera calculada por el motor:

| Herramienta | Para qué sirve |
| :--- | :--- |
| `resumen` | Panorama de la semana por estado y por cuadrante de capacidad y voluntad |
| `listar_alertas` | Lista priorizada con filtros por estado, nivel o carril |
| `explicar_contrato` | Ficha con motivos, acción, canal y momento de contacto |
| `redactar_mensaje` | Borrador de WhatsApp para aprobación |
| `motivos_frecuentes` | Patrones de la cartera |
| `plan_prevencion` | Medidas para que no lleguen a la mora, con su respaldo |
| `proximos_vencimientos` | Contratos en alerta que vencen en los próximos días |
| `simular_cambio_regla` | Efecto de cambiar el cupo o un umbral sin alterar las reglas vigentes |

**Por qué un agente.** Cada semana hay cientos de cuotas con combinaciones distintas de señales. El analista no necesita leer columnas: pregunta en lenguaje natural («¿a quién llamo primero?», «¿por qué está en alerta este contrato?», «¿qué pasa si ampliamos el cupo al 25 %?») y Compa elige qué herramientas usar, combina sus resultados y responde con motivos de negocio.

Compa puede usar Claude (`ANTHROPIC_API_KEY`, clave en https://platform.claude.com/settings/keys, modelo en `COMPA_MODELO`) o Gemini (`GEMINI_API_KEY`, clave en Google AI Studio, modelo en `GEMINI_MODELO`). Con las dos claves, `COMPA_PROVEEDOR` elige cuál usar. Sin clave funciona en modo local con comandos simples, para que el demo no dependa de internet. Si la IA falla, responde en modo local.

**Datos reales y privacidad.** Usar la IA envía información de los contratos a la API de Anthropic. Por eso, con datos reales cargados Compa se queda en modo local, salvo que `COMPA_IA_CON_DATOS_REALES=si` en `.env`. Esa opción solo debe activarse si Millennium autoriza enviar esos datos a un servicio externo.

## Privacidad y control humano

* La salida no incluye ubicaciones, rutas ni zonas; solo motivos agregados.
* Las herramientas del agente solo leen y simulan: no envían mensajes ni modifican contratos.
* Ninguna medida contractual se aplica sin revisión humana.

## Pendiente de calibrar con los datos reales

Los umbrales de `reglas_cobranza.json` salen de los hallazgos del análisis del Bloque 1, pero la proporción de casos por estado solo se validó con datos sintéticos. Al correr el motor con la salida real conviene revisar que la distribución de estados sea razonable y ajustar los umbrales de actividad si demasiados contratos quedan marcados con capacidad baja.
