# Especificación de Rediseño: Apartado `Prevención` del MVP

Documento guía para homologar `web/src/componentes/Prevencion.jsx` (y su integración en `web/src/App.jsx` y `src/api/`) con la arquitectura visual de `Inicio.jsx` y `Resultados.jsx`, conectando las predicciones vigentes del `2` al `15` de noviembre y los modelos multiobjetivo.

---

## 1. Objetivo de negocio y alcance operativo

* **Foco prioritario de Millennium:** anticipar y evitar la mora en los **`351` clientes al día** (`702` cuotas con vencimiento del `2` al `15` de noviembre), excluyendo los `147` contratos con mora previa que ya están en gestión de cobranza.
* **Propuesta de valor del módulo:** mostrar cómo Compa optimiza el tiempo limitado de asesores evitando llamadas innecesarias, actuando antes del punto de quiebre (días `4` a `6`) y derivando fallas mecánicas o eléctricas a soporte técnico en lugar de cobranza.
* **Ancla obligatoria:** conservar `id="titulo-prevencion"` en el bloque principal de medidas para mantener compatibilidad con la navegación de `BarraNav.jsx` y la ayuda visual contextual (`guiaMvp`) de `App.jsx`.

---

## 2. Homogeneización visual con `Inicio.jsx` y `Resultados.jsx`

El componente actual (`Prevencion.jsx`) usa un listado plano con barras repetitivas y un bloque lateral estático. Debe rediseñarse siguiendo los tokens de `web/src/index.css` y el lenguaje visual de `Resultados.jsx`:

* **Paleta y superficies:**
  * Fondo general: `bg-fondo` (`#EEF2F6`).
  * Tarjetas principales: `rounded-3xl border border-tinta/10 bg-white p-6 shadow-[0_18px_45px_-30px_rgba(7,15,63,.25)] lg:p-8`.
  * Bloques secundarios internos: `rounded-2xl bg-fondo/80 border border-tinta/5`.
  * Colores semánticos: tinta `#070F3F`, niebla `#4E5672`, marca `#0B1FA0`, acento ámbar `#F6B51E`, positivo `#067647` (`bg-[#ECFDF3]`), riesgo `#D9480F` (`bg-[#FFF1EB]`).
* **Tipografía:** `font-display` (`Inter Tight`) con `tracking-[-0.045em]` en el titular y clase `.resalte` en la palabra clave; `tabular-nums` en todas las cifras.
* **Prohibido abusar de barras horizontales:** sustituir las barras repetitivas por visualizaciones variadas y limpias (tarjetas de proporción, embudo o segmentos interactivos, flujo escalonado por día, y tabla plegable por defecto con `ChevronDown` para explorar cuotas).

---

## 3. Funcionalidades primordiales a implementar

1. **Cabecera ejecutiva homologada (estilo `Resultados.jsx`):**
   * Insignia `Millennium · Lizzo`, titular claro con `.resalte`, bajada de dos líneas y `3` indicadores rápidos a la derecha (`351` clientes al día, `702` cuotas `2–15` nov, `50.1%` sin llamada humana).
   * Píldoras de navegación interna por ancla hacia los bloques de la página.
2. **Distribución operativa de las `702` cuotas (`2–15` noviembre):**
   * Visualización segmentada e interactiva de los `5` carriles reales de acción:
     * `Auto-regularización sin llamada`: `352` cuotas (`50.1%`).
     * `Alerta prioritaria: fraccionamiento temprano o llamada`: `141` cuotas (`20.1%`).
     * `Preventiva: recordatorio día 4 o seguimiento`: `121` cuotas (`17.2%`).
     * `Monitoreo pasivo GPS`: `76` cuotas (`10.8%`).
     * `Prepagadas al corte`: `12` cuotas (`1.7%`).
3. **Protocolo escalonado de intervención y triage (`id="titulo-prevencion"`):**
   * Reemplazar las barras genéricas por un **flujo de decisión en 4 carriles**:
     * **Días `1–3` de fricción leve:** sin llamada humana cuando la certeza de auto-regularización es alta (`98.3%`).
     * **Día `4` tras caída operativa:** envío automático de meta diaria en WhatsApp/Lizzo para recuperar ritmo antes de cruzar al tramo crítico.
     * **Antes del día `7` en alerta prioritaria:** propuesta de **fraccionamiento temprano** (reduce la reincidencia a `3%` frente a `55%` cuando llega tarde).
     * **Falla eléctrica o parada técnica:** derivación a soporte o taller cuando el voltaje cae por debajo de `10.5 V` o la unidad queda sin actividad operativa, evitando cobranza agresiva.
4. **Explorador plegable de cuotas preventivas (`2–15` noviembre):**
   * Lista desplegable cerrada por defecto (botón con `ChevronDown` que rota `180°`, siguiendo exactamente el patrón de `Resultados.jsx`).
   * Filtro rápido por acción recomendada (`Fraccionamiento temprano`, `Recordatorio día 4`, `Sin llamada`, `Prepagada`) y buscador por `codigo_cliente`.
   * Columnas limpias: `Cliente`, `Cuota`, `Vencimiento`, `Días estimados`, `Auto-regularización`, `Acción recomendada`, más botón rápido para abrir la ficha en `Casos` o simular el mensaje en `Celular`.
5. **Hoja de ruta de validación en operación (piloto de `4` semanas):**
   * Mantener el bloque del piloto de `4` semanas en formato limpio y visual (pasos numerados horizontales o en tarjetas compactas), sin saturar de texto.

---

## 4. Servicios y datos (Backend + Respaldo estático)

* **Fuente de datos existente:** `data/processed/predicciones_cuota_multiobjetivo.csv` (`702` filas con columnas `codigo_cliente`, `n_cuota`, `fecha_esperada`, `probabilidad`, `dias_atraso_esperados`, `prob_quiebre_4d`, `prob_autoregularizacion_3d`, `accion_recomendada`).
* **Ampliación recomendada en backend (`src/api/entregable.py` y `src/api/servidor.py`):**
  * Exponer `GET /api/prevencion-cuotas` devolviendo el resumen por carril de `accion_recomendada`, conteos agregados (`351` clientes, `702` cuotas) y el listado ordenado de cuotas.
* **Respaldo estático obligatorio (`web/public/prevencion_cuotas.json` + `web/src/api.js`):**
  * Generar `web/public/prevencion_cuotas.json` desde `predicciones_cuota_multiobjetivo.csv` y agregar `obtenerPrevencionCuotas()` en `web/src/api.js` con respaldo automático al JSON estático si la API no está levantada.

---

## 5. Terminología estándar y reglas editoriales (`estilo-espanol`)

* **Vocabulario obligatorio:** `atraso`, `cuota`, `al día`, `mora`, `cupo prioritario`, `fraccionamiento temprano`, `auto-regularización`, `unidad`, `macrozona`.
* **Evitar:** jerga estadística interna (`p`-valores, `MAE`, `AUC`, `Spearman`, `n = ...`), nombres técnicos de columnas en los encabezados de tabla y paréntesis explicativos dentro de texto corrido (si hace falta una aclaración importante, colocarla en subtítulo, insignia o nota inferior).
* **Formato:** *Sentence Case* en todos los títulos y encabezados; minúscula tras dos puntos (`:`); textos cortos y orientados a decisión.
* **Desacoplamiento:** concentrar todo el contenido textual, etiquetas y configuraciones de tarjetas en un archivo dedicado (`web/src/prevencion.js`), dejando `Prevencion.jsx` limpio para la presentación e interacción.
