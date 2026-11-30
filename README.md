# Compa — Copiloto de cobranza preventiva para Lizzo

Compa es el asistente de cobranza preventiva integrado en Lizzo para Millennium (Hack[CIS] UNI 2026). Combina el historial de pagos con la actividad diaria de cada vehículo para anticipar qué conductores podrían caer en mora de 7 días o más en las próximas dos semanas, y orienta al equipo de cobranzas y al conductor con soluciones concretas antes de que venza la cuota.

## Qué problema resuelve

Cuando el equipo de cobranzas solo puede gestionar al 20 % de la cartera cada semana, guiarse únicamente por pagos pasados deja un punto ciego importante: los clientes que siempre pagaron a tiempo no muestran alertas financieras hasta que ya incumplieron.

Compa resuelve esto en dos pasos:

1. **Anticipación temprana:** detecta señales operativas en el uso del vehículo (caída frente a su ritmo habitual de kilómetros, días con batería baja, trabajo de madrugada o menor actividad antes del vencimiento) con al menos 7 días de margen para actuar.
2. **Gestión diferenciada:** separa a quienes vienen al día de quienes ya arrastran atrasos, identificando si el problema responde a liquidez, a una falla eléctrica del vehículo o a falta de orden en la fecha de pago.

## Impacto en el negocio

En la evaluación sobre las últimas dos semanas de cartera (994 cuotas y 232 atrasos reales, usando solo información previa):

* **Mayor captura con el mismo equipo:** dentro del cupo prioritario del 20 %, detecta 165 de 232 atrasos reales (82.9 % de efectividad), frente a 156 usando solo historial de pagos. En la semana más reciente alcanza 89 aciertos de 100 posibles.
* **Protección de la cartera sana:** en clientes sin atrasos previos, eleva la detección temprana de 50.0 % a 67.6 %. Con el carril preventivo adicional, logra identificar la mitad de los primeros atrasos antes de que ocurran.
* **Productividad de cobranzas:** más de 8 de cada 10 gestiones prioritarias corresponden a atrasos reales (3.5 veces más efectivo que contactar sin priorización) y reduce en 20.9 % las llamadas improductivas.
* **Privacidad de los conductores:** ni el motor ni la web exponen ubicaciones o rutas privadas; toda la telemetría se resume en indicadores agregados de actividad.

## Cómo está organizado

* **Motor predictivo (`src/pipeline_ia/`):** procesa pagos y telemetría diaria previa al vencimiento para estimar el riesgo de cada contrato y generar tanto el archivo oficial de entrega como el detalle interno para cobranzas.
* **Motor de cobranzas y asistente (`src/motor_cobranza/`, `src/agente_compa/`):** prioriza la cartera semanal, identifica la causa probable del riesgo, recomienda acuerdos preventivos (día fijo de pago, comodín anticipado o revisión técnica) y responde consultas del gestor.
* **API y aplicación web (`src/api/`, `web/`):** servicio en FastAPI conectado a una interfaz en React con radar de riesgo, cola de atención, perfil del vehículo, seguimiento de acuerdos, simulación de cupo, descarga del entregable en CSV, notas de voz y vista móvil del conductor.
* **Análisis y pruebas (`analisis-data/`, `presentacion/`, `tests/`):** estudios exploratorios, indicadores financieros de impacto y batería de pruebas automatizadas.

Nota: los datos originales, archivos procesados (`data/`), modelos entrenados y credenciales (`.env`) permanecen excluidos del repositorio por seguridad y protección de datos personales.

## Inicio rápido

```bash
# Entorno Python y pruebas
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
pytest -v

# Levantar API (usa datos reales si se configura BLOQUE1_SALIDA, o modo demostración)
uvicorn src.api.servidor:app --reload --port 8010

# Levantar interfaz web
cd web && npm install && npm run dev
```
