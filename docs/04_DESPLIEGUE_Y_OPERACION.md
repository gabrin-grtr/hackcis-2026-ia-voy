# Despliegue opcional, seguridad e insumos manuales

> **Nota para evaluadores:** el repositorio permite revisar el análisis, ejecutar las `31` pruebas automatizadas y abrir la aplicación en **modo demostración** sin necesidad de configurar servidores ni credenciales externas. Esta guía detalla cómo cargarlo con datos reales o desplegarlo en servidor de forma opcional.

---

## 1. Verificación de seguridad

* **Sin secretos ni datos privados en Git:** `.gitignore` y `.dockerignore` excluyen `.env`, `.env.*`, `data/`, credenciales, modelos binarios, `web/node_modules/` y `web/dist/`.
* **Privacidad de telemetría:** toda coordenada o traza GPS se procesa localmente y se resume en indicadores agregados; la API y el frontend nunca exponen ubicaciones.
* **Protección frente a IA externa:** `COMPA_IA_CON_DATOS_REALES=no` por defecto impide enviar datos reales a proveedores externos salvo autorización expresa.

---

## 2. Insumos manuales requeridos para operar con datos reales

1. **Carpeta `data/` (no incluida en Git):**
   * Archivo de salida del Bloque 1 indicado en `BLOQUE1_SALIDA` (por ejemplo `data/processed/bloque1_salidas_completas.csv`) y opcionalmente `BLOQUE1_SEMANAS`.
   * Archivos de `data/raw/` y `data/processed/` para exportación de entregables oficiales y perfiles GPS agregados.
2. **Archivo `.env` (partiendo de `.env.example`):**
   * `MILLENNIUM_API_BASE` y `MILLENNIUM_API_KEY`: únicamente para ingesta directa desde la API de Millennium.
   * `GEMINI_API_KEY` o `ANTHROPIC_API_KEY` *(opcionales)*: para respuestas generativas del chat; sin clave opera en modo local.
   * `OPENAI_API_KEY` *(opcional)*: para síntesis de voz con `gpt-4o-mini-tts`; sin clave usa `edge-tts` (`es-PE-AlexNeural`) de forma gratuita.
   * `CORS_ORIGINS`: orígenes permitidos separados por coma si el frontend se aloja separado de la API.

---

## 3. Ejecución local o en contenedor (opcional)

```bash
# Pruebas automatizadas
.venv/bin/python -m pytest -v

# Compilación del frontend y ejecución integrada en puerto 8010
cd web && npm ci && npm run build && cd ..
uvicorn src.api.servidor:app --host 0.0.0.0 --port 8010
```

Con Docker Compose (`Dockerfile` escucha en `${PORT:-8010}` y monta `./data:/app/data`):

```bash
cp .env.example .env
docker compose up --build
```
