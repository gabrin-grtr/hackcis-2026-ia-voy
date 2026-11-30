# Compa — Ayuda preventiva de cobranzas para Lizzo (Hack[CIS] UNI 2026)

**Compa** es el copiloto de cobranzas diseñado para integrarse en **Lizzo** (reto **Track Dorado — Millennium**, Hack[CIS] UNI 2026). Combina telemetría GPS diaria e historial de pagos para anticipar qué conductores en *leasing* vehicular caerán en 7 o más días de atraso en las próximas dos semanas, y guía tanto al equipo de cobranzas como al conductor con acciones claras y cercanas.

---

## Qué problema resuelve

Cuando el equipo de cobranzas solo puede atender a una parte de la cartera cada semana (cupo prioritario del `20 %`), mirar únicamente quién ya pagó tarde llega demasiado tarde: los clientes que venían al día no dan señales en el Excel hasta que incumplen su primera cuota.

**Compa** resuelve esto en dos frentes:
1. **Anticipa el riesgo antes del vencimiento:** detecta señales operativas en la calle (caída de kilómetros frente al ritmo habitual del vehículo, días con batería baja, trabajo de madrugada o caída de actividad en víspera de pago) al menos **`7` días antes** de que se consolide el atraso.
2. **Convierte cada alerta en una acción útil:** en lugar de llamar a presionar a todos por igual, distingue si el problema viene de liquidez, de una falla eléctrica en el vehículo o de desorden en la fecha de pago, proponiendo acuerdos preventivos que cuidan al buen pagador y al vehículo.

---

## Resultados principales

Sobre las últimas dos semanas evaluadas (`994` cuotas y `232` atrasos reales, entrenando únicamente con historial previo):

* **Efectividad en el cupo prioritario (`20 %` semanal):** detecta **`165` de `232`** atrasos reales (`82.9 %` de acierto dentro del cupo, frente a `156` usando solo historial de pagos). En la última semana alcanza **`89` de `100`** cupos acertados.
* **Detección temprana en clientes al día:** en contratos sin atrasos previos, donde el historial financiero no ve riesgo, eleva la captura de primeros atrasos de `17 / 34` (`50.0 %`) a **`23 / 34` (`67.6 %`)**. Con el carril preventivo, identifica la mitad de los primeros atrasos antes de que ocurran.
* **Productividad de cobranzas:** más de **`8` de cada `10`** gestiones prioritarias (`82.9 %`) corresponden a atrasos reales (`3.55×` frente a llamar sin priorización), reduciendo **`20.9 %`** las llamadas improductivas.
* **Cuidado de la privacidad:** ni el motor ni la interfaz web muestran ubicaciones ni rutas personales; todo se traduce a indicadores agregados de actividad.

---

## Cómo funciona

* **Motor predictivo (`src/pipeline_ia/`):** procesa cuotas y telemetría diaria tomando únicamente información previa al vencimiento, construye señales de actividad, turnos, batería y viajes, y genera tanto el archivo oficial (`codigo_cliente,fecha_corte,probabilidad`) como el detalle interno para cobranzas.
* **Motor de decisiones y asistente Compa (`src/motor_cobranza/`, `src/agente_compa/`):** ordena la cartera semanal, diagnostica capacidad frente a voluntad de pago, sugiere medidas preventivas (día fijo de pago, comodín anticipado, revisión técnica por batería baja) y responde consultas en lenguaje cotidiano.
* **API y experiencia web (`src/api/`, `web/`):** servidor en `FastAPI` conectado a una web en `React + Vite` con radar de riesgo, cola priorizada, perfil de actividad del vehículo, seguimiento de acuerdos, simulación de cupo, descarga del archivo oficial en CSV, notas de voz cercanas y vista móvil del conductor.

---

## Estructura del repositorio

```text
├── analisis-data/               # Exploración de datos, pruebas de hipótesis y reportes
├── presentacion/                # Indicadores financieros y narrativa para negocio
├── reglas-desarrollo/           # Alcance y lineamientos del proyecto
├── src/
│   ├── pipeline_ia/             # Ingesta, señales GPS, modelado predictivo y entregable
│   ├── motor_cobranza/          # Priorización, diagnóstico, reglas y prevención
│   ├── agente_compa/            # Asistente conversacional de cobranzas
│   └── api/                     # Backend FastAPI (/api/cartera, /api/entregable, /api/hallazgos, /api/voz)
├── tests/                       # Pruebas unitarias y de API (pytest)
└── web/                         # Interfaz React + Vite para cobranzas y conductor
```

> Nota: los datos originales, archivos procesados (`data/`), modelos pesados y credenciales (`.env`) permanecen fuera del repositorio por seguridad y protección de datos personales.

---

## Inicio rápido

```bash
# 1. Entorno Python y pruebas
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
pytest -v

# 2. Levantar API (usa datos reales si se configura BLOQUE1_SALIDA, o modo demo)
uvicorn src.api.servidor:app --reload --port 8010

# 3. Levantar interfaz web
cd web && npm install && npm run dev
```
