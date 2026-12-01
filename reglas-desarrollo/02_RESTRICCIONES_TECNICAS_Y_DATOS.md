# Restricciones técnicas, temporales y semánticas de los datos

Todas las restricciones aquí listadas son de cumplimiento obligatorio durante el análisis exploratorio, la ingeniería de señales, el entrenamiento y la inferencia.

---

## 1. Definición de fechas de corte y prevención de fuga de datos (regla eliminatoria)

1. **Fecha de corte para Entregable 1 (`2026-11-01`, `predicciones_contrato.csv`)**: último día con registros para el entregable original por contrato. El repositorio debe conservar la capacidad de reproducir `predicciones_contrato.csv` usando exclusivamente información hasta el `1` de noviembre.
2. **Ventana ampliada para Entregable 2 (`2026-11-08` en GPS, `predicciones_cuota.csv`)**: desde el `30` de noviembre, la API de telemetría habilita una semana adicional hasta el `8` de noviembre para predecir las `702` cuotas que vencen del `2` al `15` de noviembre.
3. **Fecha de corte operativa por cuota (instante de predicción `< T`)**: para analizar, entrenar, validar o predecir cualquier cuota con fecha esperada de pago $T$, solo puede utilizarse información (telemetría GPS e historial de pagos) estrictamente **anterior** a $T$ (y nunca posterior al corte permitido del entregable correspondiente). Incumplir esta regla anula la solución analítica.
4. **Validación cronológica obligatoria**: queda prohibido mezclar registros aleatoriamente (`shuffle=True`) en particiones de entrenamiento y validación. Toda evaluación interna debe respetar el orden temporal.
5. **Censura derecha en semana 44**: las cuotas con vencimiento entre el `26` de octubre y el `1` de noviembre (semana ISO `44`) aún no completan 7 días de observación al corte del `2026-11-01`. Quedan marcadas con `target_observable = False`: se excluyen de la etiqueta objetivo, pero se conservan como historia reciente para construir variables previas a la fecha de corte operativa de noviembre.

---

## 2. Alcance y rangos reales del *Material de apoyo*

1. **Cuotas y pagos (`millennium-cuotas-y-pagos-1nov.xlsx`)**:
   * `498` contratos y `498` unidades en relación estricta `1:1` (`5,457` cuotas semanales).
   * Historia (`pagos_historia.parquet`): `2026-08-31` al `2026-11-01` (semanas ISO `36` a `44`, `4,473` filas; `3,979` observables en semanas `36–43` con `817` atrasos $\ge 7$ días = `20.5 %`).
   * Evaluación original (`pagos_evaluacion.parquet`, Entregable 1): `2026-11-02` al `2026-11-15` (semanas ISO `45` y `46`, `984` filas de `492` clientes).
   * Evaluación por cuota (Entregable 2, cambio del `30` de noviembre): `702` cuotas en plantilla adjunta (`2` cuotas por cliente entre el `2` y el `15` de noviembre). Excluye contratos que al `1` de noviembre tenían al menos una cuota con fecha esperada hasta el `25` de octubre sin completar, incluidas las marcadas como `Refinanciada`.
2. **Telemetría GPS (API `/api/integrations/v1/code/{code}`)**:
   * Rango inicial (Entregable 1): **`2026-09-01 00:00:00` al `2026-10-31 23:59:59`** (hora Lima).
   * Extensión (`30` de noviembre, Entregable 2): habilita una semana adicional **hasta el `2026-11-08`** mediante un nuevo token privado (`X-API-Key`, nunca subirlo al repositorio ni compartirlo).
   * **Regla de consumo de API**: consultar **únicamente la semana nueva** (`2` al `8` de noviembre) sin volver a descargar septiembre ni octubre, cuidando el límite compartido de `240` peticiones por minuto.

### Cuadro oficial de rangos por etapa

| Etapa / Bloque | Fuente | Rango de fechas exacto | Regla y alcance |
| :--- | :--- | :--- | :--- |
| **1. Data disponible** | Excel (`Cuotas y pagos`) | `2026-08-31` al `2026-11-15` | `5,457` cuotas (`498` contratos). Historia hasta `2026-11-01` (`4,473` filas, semanas ISO `36–44`) y evaluación del `2` al `15` nov (`984` filas, semanas `45–46`; plantilla Entregable 2 de `702` cuotas). |
| **1. Data disponible** | API GPS (`/code/{code}`) | `2026-09-01` al `2026-11-08` | Rango original hasta `2026-10-31` (Entregable 1); desde el `30` de noviembre habilita hasta `2026-11-08` (descargar solo `2–8` nov con el nuevo token). |
| **2. Análisis y EDA (solo pagos)** | Excel | `2026-08-31` al `2026-10-25` | Semanas ISO `36–43` (`3,979` filas observables). La semana `36` (`2026-08-31` al `2026-09-06`) es válida para análisis financiero y como historial previo de pagos. |
| **2. Análisis y entrenamiento (GPS + pagos)** | Excel + GPS | `2026-09-07` al `2026-10-25` (etiquetas) / GPS previo desde `2026-09-01` | Semanas ISO `37–43` (`3,481` filas). Se excluye la semana `36` (`2026-08-31`–`2026-09-06`) como objetivo porque el GPS inicia el `2026-09-01` y no existe ventana GPS previa suficiente (especialmente `0` días para el `31` ago y `1` sep). Siempre se usa solo información `< vencimiento` de cada cuota. |
| **3. Comprobación interna (*backtesting*)** | Excel + GPS | Cortes simulados entre `2026-09-19` y `2026-10-11` (ventana 14 d) o `2026-10-18` (ventana 7 d) | Entrenamiento en semanas tempranas y comprobación cronológica en las últimas semanas observables (`42–43`, `12` al `25` de octubre), midiendo captura en Top `20 %` y mejora sobre solo pagos. |
| **4. Entrega final — Entregable 1** | Excel + GPS | Corte fijo `2026-11-01` $\rightarrow$ predice `2026-11-02` al `2026-11-15` | `predicciones_contrato.csv` (`492` contratos). Usa estrictamente datos hasta `2026-11-01` (GPS hasta `2026-10-31` y pagos hasta `2026-11-01`). |
| **4. Entrega final — Entregable 2** | Excel + GPS | Plantilla `702` cuotas (`2026-11-02` al `2026-11-15`) | `predicciones_cuota.csv` (`Recall@20%`). Predicción por cuota usando opcionalmente GPS hasta `2026-11-08` (`< vencimiento` de la cuota); atraso = pago con $\ge 7$ días o impaga al `2026-11-30`. |

---

## 3. Semántica obligatoria de los datos reales

1. **Sin señal no equivale a inactividad**: los silencios largos o días sin reportes indican falta de señal o desconexión, nunca `0 km` ni vehículo apagado ni valor vacío imputado como cero (`sin_reportes = 1` y métricas de actividad en `NaN`).
2. **Sensor `Encendido` no confiable**: no usar `Encendido` para inferir actividad; utilizar velocidad (`s > 0`) y el sensor `Movimiento` (`ON`/`OFF`).
3. **Odómetro y deduplicación**:
   * Usar diferencias positivas de `Odómetro Total` (expresado en kilómetros) con filtro anti-saltos.
   * Deduplicar siempre posiciones y eventos repetidos en el tiempo antes de calcular métricas.
4. **Sensores y eventos reales disponibles**:
   * Sensores: `Aceleracion Brusca`, `Frenado brusco`, `Giro brusco`, `Horas de motor`, `Potencia Señal`, `Batería Ext`, `Batería Int`, `GNSS / GPS`, `GPS / CPU`, `Operador`, `Satelites`, `Bloqueo`.
   * Eventos: `overspeed`, `night_driving`, `offline_duration`, `stop_duration`, `zone_in`, `zone_out`, `custom` (sin direcciones textuales por privacidad).
5. **Tratamiento de comentarios financieros**:
   * `Refinanciada` (`24` cuotas): no debe tratarse como cuota impaga.
   * `Fraccionada` (`245` cuotas): corresponde a acuerdos de pago parciales.
6. **Unidad de análisis**: el perfil de riesgo corresponde exclusivamente al **vehículo y su contrato**, nunca a la conducta personal del titular.
