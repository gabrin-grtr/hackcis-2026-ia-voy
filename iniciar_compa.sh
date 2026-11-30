#!/usr/bin/env bash
set -euo pipefail

RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$RAIZ"

if [[ ! -x ".venv/bin/uvicorn" ]]; then
  echo "Falta .venv o uvicorn. Ejecuta: python -m venv .venv && .venv/bin/pip install -r requirements.txt"
  exit 1
fi

if [[ ! -d "web/node_modules" ]]; then
  echo "Instalando dependencias de web/..."
  (cd web && npm install)
fi

API_PID=""
limpiar() {
  if [[ -n "$API_PID" ]] && kill -0 "$API_PID" 2>/dev/null; then
    kill "$API_PID" 2>/dev/null || true
  fi
}
trap limpiar EXIT INT TERM

echo "Iniciando API de Compa en http://localhost:8010 ..."
.venv/bin/uvicorn src.api.servidor:app --host 0.0.0.0 --port 8010 &
API_PID=$!

for _ in $(seq 1 20); do
  if curl -sf http://127.0.0.1:8010/api/cartera >/dev/null 2>&1; then
    break
  fi
  sleep 0.5
done

echo "Iniciando web en http://localhost:5173 (Ctrl+C para detener ambos servicios)..."
cd web
npm run dev
