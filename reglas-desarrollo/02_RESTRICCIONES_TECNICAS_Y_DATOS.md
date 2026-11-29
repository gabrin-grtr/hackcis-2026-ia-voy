# Restricciones técnicas, temporales y semánticas de los datos

Todas las restricciones aquí listadas son de cumplimiento obligatorio durante el análisis exploratorio, la ingeniería de señales, el entrenamiento y la inferencia.

---

## 1. Definición de fechas de corte y prevención de fuga de datos (regla eliminatoria)

1. **Fecha de corte global (cierre del dataset: `2026-11-01`)**: último día con registros reales en el Excel y la API GPS. Ninguna fuente puede contener ni utilizar información posterior a esa fecha.
2. **Fecha de corte operativa por cuota (instante de predicción `< T`)**: para analizar, entrenar, validar o predecir cualquier cuota con fecha esperada de pago $T$, solo puede utilizarse información (telemetría GPS e historial de pagos) estrictamente **anterior** a $T$ (y nunca posterior a la fecha de corte global `2026-11-01`). Incumplir esta regla anula la solución analítica.
3. **Validación cronológica obligatoria**: queda prohibido mezclar registros aleatoriamente (`shuffle=True`) en particiones de entrenamiento y validación. Toda evaluación interna debe respetar el orden temporal.
4. **Censura derecha en semana 44**: las cuotas con vencimiento entre el `26` de octubre y el `1` de noviembre (semana ISO `44`) aún no completan 7 días de observación a la fecha de corte global (`2026-11-01`). Quedan marcadas con `target_observable = False`: se excluyen de la etiqueta objetivo, pero se conservan como historia reciente para construir variables previas a la fecha de corte operativa de noviembre.

---

## 2. Alcance y rangos reales del *Material de apoyo*

1. **Cuotas y pagos (`millennium-cuotas-y-pagos-1nov.xlsx`)**:
   * `498` contratos y `498` unidades en relación estricta `1:1` (`5,457` cuotas semanales).
   * Historia (`pagos_historia.parquet`): `2026-08-31` al `2026-11-01` (semanas ISO `36` a `44`, `4,473` filas; `3,979` observables en semanas `36–43` con `817` atrasos $\ge 7$ días = `20.5 %`).
   * Evaluación (`pagos_evaluacion.parquet`): `2026-11-02` al `2026-11-15` (semanas ISO `45` y `46`, `984` filas de `492` clientes).
2. **Telemetría GPS (API `/api/integrations/v1/code/{code}`)**:
   * Rango real disponible en el *time_window* del token: **`2026-09-01 00:00:00` al `2026-10-31 23:59:59`** (hora Lima).

### Cuadro oficial de rangos por etapa

| Etapa / Bloque | Fuente | Rango de fechas exacto | Regla y alcance |
| :--- | :--- | :--- | :--- |
| **1. Data disponible** | Excel (`Cuotas y pagos`) | `2026-08-31` al `2026-11-15` | `5,457` cuotas (`498` contratos). Historia hasta `2026-11-01` (`4,473` filas, semanas ISO `36–44`) y evaluación del `2` al `15` nov (`984` filas, semanas `45–46`). |
| **1. Data disponible** | API GPS (`/code/{code}`) | `2026-09-01` al `2026-10-31` | Telemetría real habilitada por el token (`00:00:00` del `1` sep al `23:59:59` del `31` oct, hora Lima). |
| **2. Análisis y EDA (solo pagos)** | Excel | `2026-08-31` al `2026-10-25` | Semanas ISO `36–43` (`3,979` filas observables). La semana `36` (`2026-08-31` al `2026-09-06`) es válida para análisis financiero y como historial previo de pagos. |
| **2. Análisis y entrenamiento (GPS + pagos)** | Excel + GPS | `2026-09-07` al `2026-10-25` (etiquetas) / GPS previo desde `2026-09-01` | Semanas ISO `37–43` (`3,481` filas). Se excluye la semana `36` (`2026-08-31`–`2026-09-06`) como objetivo porque el GPS inicia el `2026-09-01` y no existe ventana GPS previa suficiente (especialmente `0` días para el `31` ago y `1` sep). Siempre se usa solo información `< vencimiento` de cada cuota. |
| **3. Comprobación interna (*backtesting*)** | Excel + GPS | Cortes simulados entre `2026-09-19` y `2026-10-11` (ventana 14 d) o `2026-10-18` (ventana 7 d) | Entrenamiento en semanas tempranas y comprobación cronológica en las últimas semanas observables (`42–43`, `12` al `25` de octubre), midiendo captura en Top `20 %` y mejora sobre solo pagos. |
| **4. Comprobación / entrega final** | Excel + GPS | Corte fijo `2026-11-01` $\rightarrow$ predice `2026-11-02` al `2026-11-15` | Semanas ISO `45–46` (`984` cuotas, `492` contratos). Usa historia de pagos hasta `2026-11-01` (incluyendo semana `44` como historia) y GPS del `2026-09-01` al `2026-10-31`. |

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
