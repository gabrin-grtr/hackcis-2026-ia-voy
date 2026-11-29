# Arquitectura referencial de máquina de estados (Bloque 2 — Cobranzas)

> **Nota**: este diseño es **estrictamente referencial** y preliminar. Queda sujeto a modificación, ajuste de umbrales o reestructuración completa conforme avancen las pruebas del Bloque 1 y se incorpore el cambio de regla de negocio del evento.

---

## 1. Matriz referencial de utilidad por métrica

| Métrica / Señal | Rol en Bloque 1 (IA) | Rol referencial en Bloque 2 (Máquina de estados) |
| :--- | :--- | :--- |
| `cuota_completada` (pago adelantado) | Filtro previo | **Compuerta de exclusión**: transiciona a `CUBIERTA_SIN_GESTION` para evitar contactos innecesarios. |
| `es_fraccionada` | Predictor | **Bifurcador de grupo**: deriva a seguimiento de acuerdos parciales (`85.34 %` de incidencia). |
| `leasing_tasa_incumplimiento_previo` | Predictor líder | **Segmentador primario**: separa contratos al día de contratos con atraso recurrente. |
| `leasing_demora_media_primer_pago_dias` e `irregularidad` | Predictores líderes | **Calibrador de oportunidad**: define el día óptimo de contacto preventivo. |
| `ruta_ritmo_km_semanal_frente_a_mes` y `diferencia_km` | Predictores (curva U) | **Diagnóstico de capacidad de pago**: distingue unidad produciendo caja frente a parálisis operativa. |
| `taxeo_impulso_kilometraje_vispera_cuota` | Alerta temprana | **Disparador en últimas 48 h**: activa recordatorio amigable si cae `< 75 %` antes del vencimiento. |
| `mecanica_voltaje_min_bateria_principal_28d` (`< 10.5 V`) | Predictor / Diagnóstico | **Filtro técnico-evasivo**: deriva a verificación técnica antes de aplicar gestión dura. |
| `taxeo_predominio_madrugada_sobre_dia_28d` y `desgaste_nocturno` | Predictores | **Indicador operativo**: alerta posible segundo turno o fatiga para validar uso del activo. |
| `ruta_cambio_zonas_ultima_semana` y `macrozona_dominante` | Predictores | **Contexto de campo**: ajusta prioridad cuando la unidad cambia bruscamente sus zonas habituales. |
| `dias_detenido_con_senal` (sin mora previa) | Acotación operativa | **Acotación de causa**: si lleva `2+` días parado con GPS activo, prioriza consulta por taller o siniestro. |

---

## 2. Flujo referencial por etapas

1. **Etapa 1 — Compuertas de exclusión**: cuotas cubiertas por adelantado (`CUBIERTA_SIN_GESTION`) o `Refinanciada` (`REFINANCIADA_EN_SEGUIMIENTO`).
2. **Etapa 2 — Filtro eléctrico/transmisión**: caídas reiteradas bajo `10.5 V` o desconexiones (`ALERTA_TECNICA_O_EVASION`).
3. **Etapa 3 — Bifurcación por grupo de contrato**:
   * **Al día**: `OPERACION_NORMAL` o `PREVENCION_TEMPRANA` (mensaje amigable si hay alerta GPS).
   * **Acuerdo fraccionado**: `SEGUIMIENTO_ACUERDO_FRACCIONADO`.
   * **Recurrente**: `COBRANZA_ACTIVA_PRIORITARIA` (si mantiene ritmo GPS), `VERIFICACION_OPERATIVA_TALLER` (si cayó su actividad) o `ESCALAMIENTO_EJECUCION` (siempre sujeto a revisión humana).
