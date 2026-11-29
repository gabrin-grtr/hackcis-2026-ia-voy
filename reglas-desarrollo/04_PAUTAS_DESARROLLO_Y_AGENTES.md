# Pautas de desarrollo y trabajo para agentes

## 1. Arquitectura y separación de responsabilidades

En todas las etapas del proyecto, el código debe mantenerse modularizado y desacoplado en funciones pequeñas, múltiples archivos y carpetas según el nivel de desacople óptimo, aplicando de forma estricta el principio de separación de responsabilidades.

Asimismo, se separa la etapa de investigación del código productivo: la exploración, las pruebas de hipótesis y los experimentos viven en `analisis-data/`, mientras que la lógica validada se consolida en `src/` sin duplicarse entre *notebooks* ni en la futura API.

Esta estructura se apoya en dos bloques independientes:
1. **Bloque 1 (`src/pipeline_ia/`)**: procesamiento de señales, inferencia de riesgo y explicabilidad.
2. **Bloque 2 (`src/motor_cobranza/`)**: ponderaciones, condiciones dinámicas, motivo de alerta, acción de cobranza y estado operativo.

---

## 2. Reproducibilidad y control del entorno

Todo experimento debe fijar semillas aleatorias para garantizar resultados consistentes. Asimismo, el código no debe incluir rutas absolutas locales y toda credencial debe cargarse únicamente desde variables de entorno (`.env`).

---

## 3. Protocolo para agentes

Antes de iniciar cualquier análisis, edición de código o redacción de entregables, todo agente debe respetar las restricciones temporales definidas en [02_RESTRICCIONES_TECNICAS_Y_DATOS.md](02_RESTRICCIONES_TECNICAS_Y_DATOS.md) y adaptar su lenguaje según la audiencia descrita en [05_ESTILO_Y_COMUNICACION.md](05_ESTILO_Y_COMUNICACION.md). Además, toda cifra, ruta o resultado reportado debe provenir directamente de ejecuciones reales y verificadas en el entorno.
