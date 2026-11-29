# Indicadores de impacto financiero y operativo (primera lectura)

Cifras calculadas sobre la validación ciega estricta (`semanas 42–43`, `994` cuotas, `232` atrasos reales ≥ 7 días, cupo operativo Top `20 %` = `199` gestiones). Expresadas en métricas directas de productividad, apalancamiento y flujo protegido sin supuestos artificiales de precios.

---

## 1. Titulares ejecutivos para primera lectura

* **Apalancamiento operativo (`3.56×`):** contactando únicamente al **`20 %`** de la cartera, el sistema protege el **`71.1 %`** de toda la morosidad futura (`165 / 232` atrasos reales).
* **Efectividad por contacto (`82.9 %`):** de cada **`10`** gestiones que realiza cobranzas dentro del cupo prioritario, más de **`8`** corresponden a contratos que efectivamente iban a caer en mora (`3.55×` frente a `23.3 %` de tasa base).
* **Ahorro de gestión improductiva (`-20.9 %`):** frente al modelo tradicional basado solo en pagos (`43` contactos en falso), el modelo con GPS reduce a `34` las llamadas innecesarias en el Top `20 %`, liberando **`9` cupos quincenales** para casos reales sin contratar más personal.
* **Rescate de cartera sana (`+35.3 %` en mora nueva):** en clientes que venían al día (donde el historial de pagos es ciego), la detección dentro del Top `20 %` sube de `50.0 %` (`17 / 34`) a **`67.6 %`** (`23 / 34`).
* **Detección preventiva temprana (`4.4×` sobre tasa base):** el carril preventivo del Bloque 2 (`10 %` semanal de clientes al día, `~28` contactos por semana) eleva la captura de primeros atrasos al **`50.0 %`** (`17 / 34`), con **`25 %`** de riesgo real frente a `5.7 %` del promedio de clientes al día.

---

## 2. Traducción financiera directa (sin inventar montos)

| Indicador de negocio | Modelo solo pagos | Solución IA + GPS (Bloque 1 + 2) | Impacto neto |
| :--- | :--- | :--- | :--- |
| Cuotas en mora capturadas (quincena `42–43`) | `156 / 232` (`67.2 %`) | **`165 / 232`** (**`71.1 %`**) | **`+9` cuotas rescatadas** cada `2` semanas |
| Proyección mensual con igual equipo (`4` sem.) | `~312` cuotas | **`~330` cuotas** | **`~18` contratos más al mes** (`~216` al año) |
| Flujo semanal protegido (si cuota promedio = `C`) | `156 × C` por quincena | **`165 × C`** por quincena | **`+18 × C` mensuales** protegidos a costo cero de nómina |
| Contactos desperdiciados en Top `20 %` | `43` de `199` (`21.6 %`) | **`34` de `199`** (`17.1 %`) | **`20.9 %` menos desgaste** en falsas alarmas |
| Primeros atrasos detectados (`Al día`, Top `20 %`) | `17 / 34` (`50.0 %`) | **`23 / 34`** (`67.6 %`) | **`+35.3 %`** en contención antes de primera caída |

---

## 3. Eficiencia de costo por tipo de acción (Bloque 2)

El motor no aplica el mismo costo de gestión a toda la cartera; concentra la intervención humana cara donde el riesgo financiero es crítico y automatiza el contacto preventivo:

* **Gestión de alto impacto y protección de activo (`78 %–80 %` de atraso real):** `84` casos en *Verificar taller o siniestro* (`80 %` de mora real) y `74` en *Cobranza firme* (`78 %` de mora real). Aquí se concentra la llamada humana y la verificación física del vehículo.
* **Gestión preventiva de bajo costo (`24 %–25 %` de atraso real):** `25` casos en *Apoyo preventivo* (`24 %`) y `4` en *Recordatorio amable* (`25 %`), resolubles con mensajería automatizada o ajuste al mejor día de pago del conductor.


---

## 4. Métricas clave para inversores (LTV, escalabilidad, *lead time* y riesgo)

1. **Ventana de anticipación (*Lead time* operativo ≥ `7` días):**
   * Todas las alertas se generan **antes de la fecha de vencimiento de la cuota (`fecha_esperada`)**, mientras la mora formal se consolida a partir del día `7` posterior. Frente a la cobranza reactiva tradicional, el equipo gana **al menos una semana completa** de margen para negociar acuerdos o prevenir la caída.
2. **Protección del *Lifetime Value* (LTV) de la cartera sana (`65.9 %` de las cuotas):**
   * Los clientes `Al día` representan la base más estable y rentable del *leasing* (`5.7 %–6.9 %` de tasa de atraso). Capturar **`67.6 %`** de sus primeros atrasos en el Top `20 %` (`+35.3 %` frente a solo pagos) y **`50.0 %`** vía carril preventivo evita que un cliente bueno se pierda, ahorrando costos de recuperación de unidad, días de vehículo parado y gastos de re-colocación a un nuevo conductor.
3. **Escalabilidad con costo marginal cercano a cero:**
   * Los modelos compactos (`156.9–193.8 KB`) procesan **`~1,000` cuotas en `10 ms`** sobre CPU estándar (sin requerir GPUs ni servidores dedicados). Duplicar o quintuplicar la flota no requiere ampliar infraestructura ni equipo de analítica.
4. **Estabilidad fuera de muestra (sin degradación semanal):**
   * Con el entrenamiento congelado en la semana `41`, el rendimiento no se degrada entre la semana `42` (`AUC = 0.9139`, `75` capturas) y la semana `43` (`AUC = 0.9395`, `89` capturas), mostrando estabilidad para operar en ciclos quincenales reales.
5. **Control de riesgo reputacional y cumplimiento (Ley 29733):**
   * El modelo evita presionar a buenos pagadores separando el carril `Al día` con acciones consultivas, y el motor de cobranza traduce la telemetría a motivos agregados de negocio sin exponer coordenadas ni rutas privadas.
