# Compa — Copiloto de cobranza preventiva para Lizzo (Millennium)

**Compa** es el copiloto de cobranza preventiva integrado en el ecosistema de **Lizzo** y **Lima Bikes** para **Millennium** (Hack[CIS] UNI 2026). Combina el historial de pagos con la actividad diaria agregada del vehículo para anticipar qué contratos caerán en atraso de `7` o más días en las próximas dos semanas y definir qué acción preventiva ejecutar antes del vencimiento.

---

## 1. Problema, solución e impacto

### El problema
Cuando el equipo de cobranzas solo puede gestionar al **20 %** de la cartera cada semana, guiarse únicamente por el historial de pagos deja un punto ciego crítico: **los clientes que siempre pagaron a tiempo no generan alertas hasta después de incumplir**. Además, tratar igual a quien atraviesa una falta temporal de liquidez, a quien sufrió una falla eléctrica y a quien solo requiere recordar su fecha genera llamadas improductivas y desgaste en la relación con el conductor.

### La solución
Compa resuelve el problema en dos capas conectadas:
1. **Anticipación temprana (Bloque 1):** combina historial de pagos con telemetría GPS diaria previa al vencimiento (caída frente al ritmo propio de kilómetros, voltaje de batería, turnos y actividad en víspera) sin fuga de datos futuros.
2. **Motor de cobranzas y acompañamiento (Bloque 2):** separa a los clientes **al día** de quienes tienen **mora previa**, identifica la causa probable del riesgo y asigna una acción concreta: silencio operativo si el conductor se regulariza solo, recordatorio al día `4`, fraccionamiento temprano, derivación a taller eléctrico o mensaje cordial en la aplicación de Lizzo o WhatsApp.

### El impacto medido
En la validación ciega sobre las últimas dos semanas observables (`994` cuotas y `232` atrasos reales de `7` o más días, usando únicamente información previa al vencimiento):
* **Mayor captura dentro del cupo Top 20 %:** detecta **`71.1 %`** de los atrasos reales (`165` de `232`, frente a `156` usando solo pagos), rescatando **`+9` contratos por quincena** con el mismo equipo.
* **Efectividad por contacto:** **`82.9 %`** de las gestiones prioritarias corresponden a un atraso real (`3.55×` frente al azar) y reduce en **`20.9 %`** las llamadas en falso.
* **Detección en cartera sana (`Al día`):** eleva la captura temprana de primeros atrasos de **`50.0 %` a `67.6 %`** (`+35.3 %`).
* **Acierto en la semana más reciente (S43):** **`89.0 %`** de precisión en el cupo prioritario.

---

## 2. Guía rápida para evaluadores

| Qué revisar | Dónde encontrarlo |
| :--- | :--- |
| **Entregables oficiales de predicción (`CSV`)** | [predicciones_contrato.csv](predicciones/predicciones_contrato.csv) (`492` contratos) y [predicciones_cuota.csv](predicciones/predicciones_cuota.csv) (`702` cuotas) |
| **Análisis interpretable y hallazgos de negocio** | [Guía de análisis e interpretación](docs/01_ANALISIS_E_INTERPRETACION.md) y reportes por dominio en [analisis-data/resultados/](analisis-data/resultados/README.md) |
| **Impacto financiero y comparativa frente al baseline** | [Impacto de negocio y presentación](docs/02_IMPACTO_NEGOCIO_Y_PRESENTACION.md) |
| **Reproducibilidad de predicciones (`Entregable 1` y `2`)** | Scripts de modelado en [analisis-data/04-entrenamiento-eval/](analisis-data/04-entrenamiento-eval/) y motor productivo en [src/pipeline_ia/](src/pipeline_ia/) |
| **Reglas de cobranza, máquina de estados y prevención** | [src/motor_cobranza/](src/motor_cobranza/README.md) y [Arquitectura y pautas de diseño](docs/03_ARQUITECTURA_Y_PAUTAS_DISENO.md) |
| **Pruebas automatizadas y ejecución opcional** | [Despliegue opcional e insumos manuales](docs/04_DESPLIEGUE_Y_OPERACION.md) |

---

## 3. Checklist completo del reto (cumplido)

- [x] **Entregable 1 (`predicciones_contrato.csv`):** predicción por contrato al corte del `1` de noviembre de `2026`, generada exclusivamente con información previa al corte.
- [x] **Entregable 2 (`predicciones_cuota.csv`):** predicción por cuota individual sobre las `702` cuotas del `2` al `15` de noviembre para clientes al día al `1` de noviembre, incorporando telemetría hasta el `8` de noviembre.
- [x] **Ganancia cuantificable sobre *baseline*:** mejora verificada en `Recall@20%` (`71.1 %` frente a `67.2 %`), efectividad (`82.9 %` frente a `78.4 %`) y detección de primeros atrasos en clientes al día (`67.6 %` frente a `50.0 %`).
- [x] **Motivo y acción en lenguaje de negocio:** cada alerta entrega motivo principal, diagnóstico y guion listo para el equipo de cobranzas sin interpretación técnica.
- [x] **Hallazgos operativos de alto valor:** punto de quiebre entre los días `4` y `6`, caída en víspera, impacto del fraccionamiento temprano (`3 %` frente a `55 %` de reincidencia), alertas de batería bajo `10.5 V` y efecto arrastre entre cuotas.
- [x] **Privacidad y pruebas automatizadas:** `31` pruebas automatizadas (`pytest`) aprobadas; ninguna vista ni respuesta expone ubicaciones exactas ni datos reales en el repositorio.

---

## 4. Organización del repositorio

* `predicciones/`: entregables oficiales solicitados (`predicciones_contrato.csv` y `predicciones_cuota.csv`).
* `docs/`: documentación consolidada para evaluación (`01` a `04`).
* `analisis-data/`: scripts modulares de análisis (`01` a `05`) y reportes temáticos desacoplados (`resultados/01..06`).
* `src/pipeline_ia/`: generación y exportación reproducible de predicciones y entregables.
* `src/motor_cobranza/`: priorización por cupo, diagnóstico de capacidad frente a voluntad, máquina de estados y reglas (`reglas_cobranza.json`).
* `src/agente_compa/`: asistente de soporte al gestor con modo local autónomo.
* `src/api/` y `web/`: API en FastAPI e interfaz MVP en React (con modo demostración si no se cargan datos locales).
* `tests/`: batería de `31` pruebas automatizadas de motor, reglas y API.

---

## 5. Verificación local rápida (opcional)

```bash
# Ejecutar pruebas automatizadas (31 tests en modo autónomo)
.venv/bin/python -m pytest -v

# Compilar interfaz web
cd web && npm ci && npm run build
```

Para ejecutar con datos reales o desplegar en servidor (Docker / Azure), revisar [Despliegue opcional e insumos manuales](docs/04_DESPLIEGUE_Y_OPERACION.md).
