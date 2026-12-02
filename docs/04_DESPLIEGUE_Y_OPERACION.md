# Despliegue, seguridad e insumos manuales

## 1. Verificación de seguridad y despliegue

* **Sin secretos ni datos en el repositorio:** `.gitignore` y `.dockerignore` excluyen `.env`, `.env.*`, `data/`, credenciales, modelos binarios, `web/node_modules/` y `web/dist/`.
* **Contenedor multi-etapa listo para producción (`Dockerfile` + `docker-compose.yml`):** compila el frontend en `web/dist` y levanta FastAPI + archivos estáticos en un solo servicio escuchando en `${PORT:-8010}` con volumen externo `./data:/app/data`.
* **CORS configurable:** `CORS_ORIGINS` en `src/api/servidor.py` restringe orígenes permitidos por defecto a `localhost:5173` y `127.0.0.1:5173`, ampliable por variable de entorno.
* **Protección frente a IA externa:** `COMPA_IA_CON_DATOS_REALES=no` por defecto impide enviar contexto real a APIs de terceros sin autorización explícita.

---

## 2. Qué debe brindarse manualmente en producción

1. **Datos de cartera y telemetría (carpeta `data/`, nunca en Git):**
   * Archivo procesado del Bloque 1 indicado en `BLOQUE1_SALIDA` (por ejemplo `data/processed/bloque1_salidas_completas.csv`) y opcionalmente `BLOQUE1_SEMANAS`.
   * Archivos fuente en `data/raw/` y `data/processed/` cuando se requieran perfiles GPS locales y exportación oficial de entregables.
2. **Credenciales y variables en `.env` (partiendo de `.env.example`):**
   * `MILLENNIUM_API_BASE` y `MILLENNIUM_API_KEY`: únicamente para ingesta directa desde la API de telemetría de Millennium.
   * `GEMINI_API_KEY` o `ANTHROPIC_API_KEY` *(opcionales)*: para chat generativo del gestor; sin clave opera en modo local.
   * `OPENAI_API_KEY` *(opcional)*: para síntesis de voz con `gpt-4o-mini-tts`; sin clave utiliza `edge-tts` (`es-PE-AlexNeural`) de forma gratuita.
   - `COMPA_IA_CON_DATOS_REALES=si`: activar solo con autorización expresa de Millennium.
   * `CORS_ORIGINS`: orígenes permitidos separados por coma si el frontend se aloja separado de la API.

---

## 3. Comandos de verificación y arranque

```bash
# Pruebas automatizadas del backend y motor (31 tests)
.venv/bin/python -m pytest -v

# Compilación y linter del frontend
cd web && npm run build && npm run lint

# Ejecución local integrada
uvicorn src.api.servidor:app --host 0.0.0.0 --port 8010
```
