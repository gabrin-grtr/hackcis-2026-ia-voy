# Arquitectura y pautas de diseño y desarrollo (Compa)

## 1. Arquitectura modular y desacoplada

El repositorio separa la investigación exploratoria del código productivo y de la interfaz web:

* `analisis-data/`: scripts exploratorios, pruebas de hipótesis, entrenamiento y reportes temáticos (`resultados/01..06`).
* `src/pipeline_ia/`: generación y exportación reproducible de los entregables oficiales (`predicciones_contrato.csv` y `predicciones_cuota.csv`).
* `src/motor_cobranza/`: priorización por cupo, diagnóstico de capacidad frente a voluntad, máquina de estados (`maquina_estados.py`), contacto (`contacto.py`) y reglas parametrizables (`reglas_cobranza.json`).
* `src/agente_compa/`: asistente conversacional para el gestor con caja de herramientas y modo local sin dependencia obligatoria de API externa.
* `src/api/`: servicio FastAPI que expone cartera, entregables, prevención, seguimiento, perfil agregado, chat y síntesis de voz.
* `web/`: aplicación React + Vite + Tailwind CSS + Motion.

---

## 2. Pautas de diseño de producto y código

* **Identificador de negocio único:** toda gestión visible para el equipo de cobranzas usa `codigo_cliente`, evitando mostrar IDs internos de rastreo GPS como identificador principal.
* **Control humano obligatorio:** las propuestas enviadas al conductor (fraccionamiento, cambio de fecha, uso de comodín o reporte de taller) se registran como solicitudes pendientes de confirmación por el asesor de Millennium.
* **Respeto por la privacidad:** las rutas y coordenadas exactas nunca salen hacia el frontend ni hacia respuestas del agente.
* **Simulación coherente de Lizzo+:** los niveles (`Go`, `Top`, `Vip`) reflejan los beneficios oficiales vigentes y solo se asignan a clientes con historial puntual coherente; clientes con mora o riesgo alto permanecen sin nivel.
* **Mensajería empática y directa:** las plantillas combinan saludo cordial, mensaje directo y cierre con agradecimiento, manteniendo naturalidad.
* **Modo demostración autónomo:** si faltan datos locales en `data/` o claves externas en `.env`, la plataforma funciona íntegramente con datos sintéticos y voz neural gratuita.
