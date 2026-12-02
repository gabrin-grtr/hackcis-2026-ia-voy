# Etapa 1: compilar frontend React + Vite
FROM node:22-alpine AS web-build
WORKDIR /app/web
COPY web/package.json web/package-lock.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

# Etapa 2: API FastAPI + archivos estáticos compilados
FROM python:3.12-slim
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

COPY requirements-api.txt ./
RUN pip install --no-cache-dir -r requirements-api.txt

COPY src/ ./src/
COPY --from=web-build /app/web/dist ./web/dist

EXPOSE 8010
CMD ["sh", "-c", "uvicorn src.api.servidor:app --host 0.0.0.0 --port ${PORT:-8010}"]
