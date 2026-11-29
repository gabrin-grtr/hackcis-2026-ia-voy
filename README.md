# Radar preventivo de cobranza con telemetría GPS (Hack[CIS] UNI 2026)

Solución desarrollada para el reto **Track Dorado — Millennium** en Hack[CIS] UNI 2026. El proyecto responde a una necesidad concreta del negocio de *leasing* vehicular: anticipar qué contratos pasarán a tener 7 o más días de atraso en las próximas dos semanas usando telemetría GPS diaria e historial de pagos, y orientar qué acción debería tomar cobranzas en cada caso.

---

## De qué trata la solución

En una operación de cobranza con capacidad limitada (cupo prioritario del Top 20 % semanal), mirar únicamente el historial de pagos llega tarde cuando un cliente que venía al día empieza a perder liquidez. La telemetría GPS permite detectar ese desgaste operativo días antes del vencimiento de la cuota: caída de actividad frente al ritmo propio del vehículo, días con batería baja, pérdida de señal GNSS, cambios de zona o desaceleración en víspera de pago.

La arquitectura se divide en dos bloques desacoplados:

1. **Bloque 1 — Motor predictivo de riesgo (`src/pipeline_ia/`):** ingiere cuotas, pagos y telemetría GPS punto en el tiempo (siempre antes de la fecha esperada de cada cuota, sin fuga temporal), extrae señales de negocio y micro-dinámica de viajes, y estima la probabilidad de atraso ≥ 7 días mediante un ensamble robusto (`CatBoost + XGBoost`) combinado con un modelo especialista para clientes sin mora previa.
2. **Bloque 2 — Motor de acciones de cobranza (`src/motor_cobranza/`):** consume las probabilidades, el percentil semanal, el carril del cliente (`Al día` frente a `Con mora previa`) y las señales explicativas del Bloque 1 para recomendar la acción de cobranza adecuada (recordatorio preventivo, soporte técnico por batería o actividad detenida, fraccionamiento o gestión intensiva), respetando la Ley 29733.

---

## Resultados alcanzados en el Bloque 1

Evaluación bajo corte temporal estricto (entrenamiento únicamente hasta la semana `41`, validación ciega en las últimas dos semanas `42–43`, `994` cuotas):

* **Efectividad en el cupo prioritario (Top 20 %):** en las semanas `42–43` (`199` alertas sobre `232` atrasos reales), el modelo final captura **`165 / 232`** atrasos reales (**`82.91 %`** del techo máximo posible, `AUC-ROC = 0.9264`, `PR-AUC = 0.8230`), frente a `156 / 232` (`78.39 %` del techo) de la referencia basada solo en pagos (`+9` atrasos reales adicionales). En la semana `43` alcanza **`89 / 100`** (`89.00 %` del techo, `AUC-ROC = 0.9395`).
* **Detección temprana en mora nueva (clientes al día):** al incorporar micro-dinámica de viajes y *z-scores* personalizados por unidad, la efectividad Top `20 %` en contratos sin mora previa sube de `50.00 %` (`17 / 34`, solo pagos) a **`67.65 %`** (`23 / 34`, **`+35.3 %`** de mejora relativa) y el `AUC` pasa de `0.6815` a **`0.7889`**.
* **Velocidad de inferencia:** los esquemas depurados (`15` y `35` variables) procesan ~`1,000` cuotas en alrededor de `10 ms`.

---

## Estructura del repositorio

```text
├── analisis-data/                  # EDA, pruebas de hipótesis (H1-H16) y reportes de modelado
│   └── 04-entrenamiento-eval/
│       ├── ENTREGA_BLOQUE1_PARA_BLOQUE2.md      # Contrato de salida, métricas y guía para Bloque 2
│       └── RESUMEN_COMPLETO_MODELADO_Y_PIPELINES.md
├── presentacion/                   # Narrativa y presentación de resultados para negocio
├── reglas-desarrollo/              # Reglas del proyecto, restricciones técnicas y estilo
├── scripts/                        # Utilidades de extracción inicial de telemetría
└── src/
    ├── pipeline_ia/                # Bloque 1: ingesta, señales GPS, micro-dinámica y exportación
    │   ├── ingesta_pagos.py
    │   ├── procesamiento_gps.py
    │   ├── extractor_microdinamica.py
    │   ├── catalogo_senales.py
    │   ├── config_modelo.py
    │   └── exportar_bloque1.py     # Genera salida unificada (Parquet/CSV/JSON) para Bloque 2
    └── motor_cobranza/             # Bloque 2: motor de decisión y reglas de cobranza
```

> Nota: los datos originales, archivos procesados (`.parquet`, `.csv`), modelos pesados y credenciales (`.env`) permanecen excluidos del repositorio por seguridad y protección de datos personales (Ley 29733).

---

## Cómo empezar (para el equipo)

1. Revisar el contrato de salida y las recomendaciones de integración en [`analisis-data/04-entrenamiento-eval/ENTREGA_BLOQUE1_PARA_BLOQUE2.md`](analisis-data/04-entrenamiento-eval/ENTREGA_BLOQUE1_PARA_BLOQUE2.md).
2. Configurar el entorno virtual e instalar dependencias:
   ```bash
   python -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   ```
3. Con los datos procesados en `data/processed/` y `data/features/`, generar el archivo completo de salidas del Bloque 1 (`129` columnas con todas las variables preprocesadas, métricas estadísticas, probabilidades y campos operativos):
   ```bash
   python src/pipeline_ia/exportar_bloque1.py
   ```
