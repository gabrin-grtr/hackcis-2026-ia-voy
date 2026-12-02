# Compa — Copiloto de cobranza preventiva para Lizzo (Millennium)

**Compa** es el copiloto de cobranza preventiva integrado en el ecosistema de **Lizzo** y **Lima Bikes** para **Millennium** (Hack[CIS] UNI 2026). Transforma la actividad diaria del vehículo y el historial de pagos en alertas tempranas y acuerdos preventivos antes de que el conductor caiga en atraso.

---

## 1. Problema, solución e impacto

### El problema
Cuando un equipo de cobranzas solo puede contactar al **20 %** de la cartera por semana, priorizar únicamente por historial de pagos deja un punto ciego crítico: **los clientes que siempre pagaron a tiempo no generan ninguna alerta hasta después de incumplir**. Además, tratar por igual a quien tiene falta de liquidez temporal, a quien sufrió una falla eléctrica en el vehículo y a quien simplemente necesita recordar su fecha desgasta al equipo y al conductor.

### La solución
Compa une analítica predictiva con acompañamiento operativo en dos capas:
1. **Anticipación temprana (Bloque 1):** combina pagos previos con señales agregadas de telemetría GPS (caída de kilómetros frente al ritmo propio, voltaje de batería, turnos y víspera de cuota) respetando estrictamente la fecha de corte previa al vencimiento.
2. **Gestión diferenciada y humana (Bloque 2):** separa a los clientes **al día** de quienes ya tienen **mora previa**, diagnostica la causa probable (capacidad operativa, voluntad de pago o falla eléctrica) y propone acciones ejecutables —desde silencio operativo cuando el conductor se regulariza solo hasta recordatorio al día 4, fraccionamiento temprano, revisión en taller o nota de voz amigable firmada por su asesora en la app de Lizzo o WhatsApp.

### El impacto medido
Evaluado sobre las últimas dos semanas observables (`994` cuotas y `232` atrasos reales de `7` o más días, usando solo datos previos):
* **Mayor captura con el mismo equipo:** dentro del cupo prioritario del `20 %`, captura **`71.1 %`** de los atrasos reales (`165` de `232`, frente a `156` usando solo pagos), rescatando **`+9` contratos por quincena**.
* **Efectividad operativa:** **`82.9 %`** de efectividad por contacto (`8` de cada `10` gestiones corresponden a un atraso real) y **`20.9 %` menos alertas en falso**.
* **Protección de la cartera sana:** eleva la detección temprana de primeros atrasos en clientes sin mora previa de **`50.0 %` a `67.6 %`** (`+35.3 %`).
* **Acierto semanal reciente:** alcanza **`89.0 %`** de precisión en el cupo prioritario de la semana más reciente.
* **Privacidad protegida:** ninguna vista ni respuesta de API expone ubicaciones exactas ni rutas privadas del conductor.

---

## 2. Checklist completo del reto (cumplido)

- [x] **Entregable 1 (`predicciones_contrato.csv`):** predicción por contrato al corte del `1` de noviembre de `2026`, reproducible desde `src/pipeline_ia/` usando únicamente información previa al corte.
- [x] **Entregable 2 (`predicciones_cuota.csv`):** predicción por cuota individual sobre las `702` cuotas del `2` al `15` de noviembre (clientes al día al `1` de noviembre, incorporando la semana adicional de GPS hasta el `8` de noviembre).
- [x] **Mejora cuantificable frente al *baseline*:** ganancia verificada en `Recall@20%` (`71.1 %` frente a `67.2 %`), efectividad (`82.9 %` frente a `78.4 %`) y detección en cartera sana (`67.6 %` frente a `50.0 %`).
- [x] **Motivo y acción en lenguaje de negocio:** cada alerta incluye motivo principal, diagnóstico y guion listo para aprobar sin jerga técnica.
- [x] **Hallazgos operativos de alto valor:** punto de quiebre entre los días `4` y `6`, caída en víspera, impacto del fraccionamiento temprano (`3 %` frente a `55 %` de reincidencia), alertas de batería bajo `10.5 V` y efecto arrastre entre cuotas.
- [x] **MVP interactivo completo:** aplicación web en React + API FastAPI con **Portada**, **Radar**, **Casos**, **Lizzo+** (beneficios oficiales y simulador de retorno), **Celular del conductor** (voz neural y respuestas), **Prevención** (protocolo en `4` etapas y simulador de cupo) y **Resultados** (descarga oficial de CSV y guías tutoriales interactivas).
- [x] **Privacidad y pruebas automatizadas:** `31` pruebas automatizadas (`pytest`) aprobadas, compilación de producción (`vite build`) sin errores y exclusión total de datos reales y secretos en Git y Docker.

---

## 3. Pautas de diseño, arquitectura y desarrollo

* **Documentación estructurada (`docs/`):**
  * [Guía de análisis interpretable](docs/01_ANALISIS_E_INTERPRETACION.md)
  * [Impacto de negocio y presentación](docs/02_IMPACTO_NEGOCIO_Y_PRESENTACION.md)
  * [Arquitectura y pautas de diseño](docs/03_ARQUITECTURA_Y_PAUTAS_DISENO.md)
  * [Despliegue, seguridad e insumos manuales](docs/04_DESPLIEGUE_Y_OPERACION.md)
* **Separación estricta de responsabilidades:**
  * `analisis-data/`: scripts modulares (`01` a `05`) y reportes temáticos (`resultados/01..06`).
  * `src/pipeline_ia/`: inferencia y exportación reproducible de entregables.
  * `src/motor_cobranza/`: reglas de cupo, diagnóstico operativo, máquina de estados y plantillas empáticas (`reglas_cobranza.json`).
  * `src/agente_compa/`: asistente conversacional y caja de herramientas con respaldo local automático.
  * `src/api/`: API REST en FastAPI (`/api/cartera`, `/api/entregable`, `/api/prevencion-cuotas`, `/api/voz`, `/api/chat`, `/api/hallazgos`).
  * `web/`: interfaz React + Vite + Tailwind CSS + Motion.
* **Principios de producto:**
  * Identificación de gestión siempre por `codigo_cliente` (nunca exponer IDs internos de rastreo GPS como identificador principal de negocio).
  * Aprobación humana obligatoria antes de enviar mensajes o confirmar acuerdos contractuales.
  * Modo demostración autónomo cuando no existen datos reales locales ni claves externas.

---

## 4. Despliegue, seguridad y qué debe brindarse manualmente

### Verificación de seguridad y despliegue
* **Contenedor listo para producción:** `Dockerfile` multi-etapa (compila `web/dist` y ejecuta `uvicorn` escuchando en `${PORT:-8010}`) y `docker-compose.yml` con montaje externo de `./data:/app/data`.
* **Higiene de repositorio:** `.gitignore` y `.dockerignore` bloquean `.env`, `.env.*`, `data/`, credenciales, modelos binarios y artefactos pesados. Historial de commits verificado sin claves ni datos personales expuestos.
* **CORS configurable:** `src/api/servidor.py` acepta la variable `CORS_ORIGINS` (por defecto `http://localhost:5173,http://127.0.0.1:5173`).
* **Protección de datos ante IA externa:** con datos reales cargados, `COMPA_IA_CON_DATOS_REALES` permanece en `no` por defecto para evitar envíos a proveedores externos sin autorización expresa.

### Qué debe brindarse manualmente al desplegar o evaluar con datos reales
1. **Datos de cartera y telemetría (carpeta `data/`, nunca en Git):**
   * Archivo de salida del Bloque 1 indicado en `BLOQUE1_SALIDA` (por ejemplo `data/processed/bloque1_salidas_completas.csv`) y opcionalmente `BLOQUE1_SEMANAS`.
   * Archivos base del entorno (`data/raw/` / `data/processed/` para los entregables CSV y perfiles GPS locales).
2. **Variables de entorno y APIs externas (archivo `.env`, basado en `.env.example`):**
   * `MILLENNIUM_API_BASE` y `MILLENNIUM_API_KEY`: únicamente si se va a ejecutar extracción directa desde la API de telemetría de Millennium.
   * `GEMINI_API_KEY` o `ANTHROPIC_API_KEY` (opcionales): para habilitar respuestas generativas en el chat del gestor; sin clave, Compa opera en modo local determinista.
   * `OPENAI_API_KEY` (opcional): para síntesis de voz con `gpt-4o-mini-tts`; sin clave, usa `edge-tts` (`es-PE-AlexNeural`) de forma gratuita y con respaldo del navegador.
   * `COMPA_IA_CON_DATOS_REALES=si`: solo si Millennium autoriza enviar contexto agregado a la API de IA externa.
   * `CORS_ORIGINS`: lista separada por comas si el frontend se aloja en un dominio distinto al de la API.

---

## 5. Inicio rápido local

```bash
# 1. Entorno Python y pruebas (31 tests)
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
.venv/bin/python -m pytest -v

# 2. Compilar interfaz web
cd web && npm ci && npm run build && cd ..

# 3. Levantar API + web integrada (puerto 8010)
uvicorn src.api.servidor:app --host 0.0.0.0 --port 8010
```

Con Docker Compose:

```bash
cp .env.example .env
docker compose up --build
```
