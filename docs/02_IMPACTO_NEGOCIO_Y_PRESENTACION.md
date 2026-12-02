# Impacto financiero, operativo y de negocio (Compa)

Cifras calculadas sobre la validación ciega estricta (`semanas 42–43`, `994` cuotas, `232` atrasos reales de `7` o más días y cupo operativo Top `20 %` = `199` gestiones), expresadas en productividad y flujo protegido sin supuestos artificiales.

---

## 1. Titulares ejecutivos

* **Apalancamiento operativo (`3.56×`):** contactando únicamente al **`20 %`** de la cartera, el sistema protege el **`71.1 %`** de toda la morosidad futura (`165 / 232` atrasos reales).
* **Efectividad por contacto (`82.9 %`):** más de **`8` de cada `10`** gestiones dentro del cupo prioritario corresponden a contratos que iban a caer en mora (`3.55×` frente al `23.3 %` de tasa base).
* **Ahorro de gestión improductiva (`-20.9 %`):** frente al modelo basado solo en pagos (`43` falsas alarmas), incorporar GPS reduce a `34` las llamadas innecesarias en el Top `20 %`, liberando **`9` cupos quincenales** para casos reales sin ampliar el equipo.
* **Rescate de cartera sana (`+35.3 %` en mora nueva):** en clientes al día, la detección dentro del Top `20 %` sube de `50.0 %` (`17 / 34`) a **`67.6 %`** (`23 / 34`).

---

## 2. Comparativa directa frente al modelo base

| Indicador de negocio | Modelo solo pagos | Compa (Pagos + GPS) | Impacto neto |
| :--- | :---: | :---: | :--- |
| **Cuotas en mora capturadas (quincena)** | `156 / 232` (`67.2 %`) | **`165 / 232`** (**`71.1 %`**) | **`+9` cuotas rescatadas** cada `2` semanas |
| **Proyección mensual con igual equipo** | `~312` cuotas | **`~330` cuotas** | **`~18` contratos más al mes** |
| **Contactos desperdiciados en Top 20 %** | `43` de `199` (`21.6 %`) | **`34` de `199`** (`17.1 %`) | **`20.9 %` menos desgaste** operativo |
| **Primeros atrasos detectados (`Al día`)** | `17 / 34` (`50.0 %`) | **`23 / 34`** (`67.6 %`) | **`+35.3 %`** en contención temprana |
| **Acierto en semana más reciente (S43)** | `83.0 %` | **`89.0 %`** | **`+6` aciertos** por cada `100` alertas |

---

## 3. Eficiencia por tipo de acción (Bloque 2)

El motor concentra la intervención humana en los casos de riesgo crítico y automatiza el acompañamiento preventivo:

* **Gestión de alto impacto y protección de activo (`78 %–80 %` de atraso real):** verificación operativa en taller o cobranza prioritaria.
* **Gestión preventiva de bajo costo (`24 %–25 %` de atraso real):** apoyo preventivo y recordatorio al día `4` mediante mensajes en la app de Lizzo o WhatsApp y ajuste al mejor día de pago del conductor.
* **Silencio operativo:** evita llamadas innecesarias cuando la unidad mantiene su ritmo habitual y presenta alta certeza de auto-regularización.

---

## 4. Escalabilidad y cumplimiento

* **Anticipación mínima de `7` días:** todas las alertas se emiten antes de la fecha esperada de pago.
* **Costo marginal cercano a cero:** los modelos ligeros procesan `~1,000` cuotas en `10 ms` sobre CPU estándar sin requerir GPU.
* **Protección de datos (Ley 29733):** la telemetría se traduce en indicadores agregados de actividad; nunca se exponen ubicaciones exactas ni rutas privadas.
