# Compa — Copiloto preventivo de cobranzas para Lizzo (Hack[CIS] UNI 2026)

**Compa** es el sistema inteligente de ayuda y cobranza preventiva desarrollado para integrarse en **Lizzo** (reto **Track Dorado — Millennium**, Hack[CIS] UNI 2026). Combina telemetría GPS diaria e historial de pagos para anticipar qué conductores en *leasing* vehicular entrarán en atraso de 7 o más días en las próximas dos semanas, y orienta tanto al equipo de cobranzas como al propio conductor con acciones claras y humanas.

---

## Qué problema resuelve

En un negocio de *leasing* con capacidad de gestión limitada (cupo prioritario del `20 %` semanal), mirar únicamente quién ya pagó tarde llega cuando el problema ya explotó: los clientes que venían al día no muestran alertas financieras hasta que incumplen su primera cuota.

**Compa** resuelve esto en dos frentes:
1. **Anticipa el riesgo antes del vencimiento:** detecta desgaste operativo en la calle (caída de kilómetros frente al ritmo habitual del vehículo, días con batería baja, trabajo de madrugada o caída en víspera de pago) al menos **`7` días antes** de que se consolide la mora.
2. **Convierte cada alerta en una acción útil:** en lugar de aplicar el mismo guion de presión a toda la cartera, distingue si el problema es de liquidez, falla eléctrica del vehículo o desorden en la fecha de pago, proponiendo acuerdos preventivos que protegen al cliente sano y al activo.

---

## Resultados verificados

Evaluación bajo corte temporal estricto (entrenamiento congelado hasta la semana `41` y validación ciega en las semanas `42–43`, `994` cuotas y `232` atrasos reales):

* **Efectividad en el cupo prioritario (`20 %` semanal):** captura **`165 / 232`** atrasos reales (`82.91 %` del techo máximo posible, `AUC-ROC = 0.9264`), frente a `156 / 232` usando solo historial de pagos (`89 / 100` en semana `43`).
* **Detección temprana en clientes al día:** en contratos sin mora previa (donde el historial de pagos es ciego), eleva la captura en el Top `20 %` de `50.00 %` (`17 / 34`) a **`67.65 %`** (`23 / 34`, **`+35.3 %` de mejora relativa**). Con el carril preventivo del Bloque 2, identifica al **`50 %`** (`17 / 34`) de los primeros atrasos.
* **Productividad de cobranzas:** más de **`8` de cada `10`** gestiones del cupo prioritario (`82.9 %`) corresponden a atrasos reales (`3.55×` frente al azar), reduciendo en **`20.9 %`** las llamadas improductivas.
* **Privacidad por diseño (Ley 29733):** ni el motor de cobranza ni la interfaz web exponen coordenadas GPS ni rutas privadas; todo se traduce a indicadores agregados de actividad.

---

## Cómo funciona la plataforma

* **Bloque 1 — Motor predictivo (`src/pipeline_ia/`):** limpia cuotas y telemetría diaria sin fuga temporal, construye señales de negocio y micro-dinámica de viajes (`CatBoost + XGBoost` + especialista en clientes al día) y exporta tanto el entregable oficial (`codigo_cliente,fecha_corte,probabilidad`) como el dataset interno completo.
* **Bloque 2 — Motor de decisiones y asistente Compa (`src/motor_cobranza/`, `src/agente_compa/`):** prioriza la cartera semanal, diagnostica capacidad frente a voluntad de pago, sugiere medidas preventivas (día fijo de pago, comodín anticipado, revisión técnica por batería baja) y responde consultas en lenguaje natural (Anthropic, Gemini o modo local).
* **API y experiencia web (`src/api/`, `web/`):** servidor en `FastAPI` con radar de riesgo, cola priorizada, perfil de actividad del vehículo, seguimiento de acuerdos, simulación de cupo, entregable oficial descargable en CSV, síntesis de voz neural peruana (`edge-tts` / OpenAI TTS) y vista móvil del conductor.

---

## Estructura del repositorio

```text
├── analisis-data/               # EDA, pruebas estadísticas, reportes y evaluación de impacto
├── presentacion/                # Indicadores financieros y narrativa para negocio
├── reglas-desarrollo/           # Reglas del proyecto, restricciones técnicas y de datos
├── src/
│   ├── pipeline_ia/             # Bloque 1: ingesta, señales GPS, micro-dinámica y entregable
│   ├── motor_cobranza/          # Bloque 2: priorización, diagnóstico, reglas y prevención
│   ├── agente_compa/            # Asistente conversacional de cobranzas
│   └── api/                     # Backend FastAPI (/api/cartera, /api/entregable, /api/hallazgos, /api/voz)
├── tests/                       # Pruebas unitarias y de API (pytest)
└── web/                         # Interfaz React + Vite para cobranzas y vista del conductor
```

> Nota: los datos originales, archivos procesados (`data/`), modelos entrenados pesados y credenciales (`.env`) permanecen excluidos del repositorio por seguridad y protección de datos personales.

---

## Inicio rápido

```bash
# 1. Entorno Python y pruebas
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
pytest -v

# 2. Levantar API (con datos reales o modo demostración si no existe BLOQUE1_SALIDA)
uvicorn src.api.servidor:app --reload --port 8010

# 3. Levantar interfaz web
cd web && npm install && npm run dev
```
