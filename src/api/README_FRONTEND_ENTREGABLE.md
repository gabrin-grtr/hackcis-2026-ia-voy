# Guía para el agente del frontend: entregable oficial y hallazgos del Bloque 1

> **Estado de la página de Resultados (`web/src/componentes/Resultados.jsx` y `web/src/hallazgos.js`):** queda **finalizada y cerrada** tras su revisión visual, estadística y de terminología oficial del Excel. **No modificar estos archivos en próximas iteraciones.**

Este documento indica qué *endpoints* nuevos existen en la API (`src/api/servidor.py`) y qué debe construirse en `web/` sin eliminar ninguna vista actual ni el formato completo interno (`data/processed/bloque1_salidas_completas.*`).

---

## 1. Endpoints disponibles en `src/api/servidor.py`

### A. `GET /api/entregable`
Devuelve el JSON listo para renderizar la **tabla oficial** y las **estadísticas** del entregable (`codigo_cliente, fecha_corte, probabilidad`):
* `fecha_corte`: fecha de corte del entregable (`"2026-11-01"`).
* `origen`: archivo cargado (`entregable_millennium_2026-11-01.csv` o `"datos de demostración"`).
* `estadisticas`:
  * `total_clientes`, `probabilidad_media`, `probabilidad_mediana`, `probabilidad_p90`, `probabilidad_min`, `probabilidad_max`.
  * `por_nivel`: arreglo con `{nivel, cantidad, porcentaje}` para `Crítico`, `Alto`, `Moderado`, `Bajo`.
  * `histograma`: arreglo con `{rango, cantidad}` en `5` tramos (`0-20 %` a `80-100 %`).
* `registros`: arreglo ordenado de mayor a menor probabilidad con `{codigo_cliente, fecha_corte, probabilidad, nivel_riesgo}`.

### B. `GET /api/entregable/csv`
Descarga directa (`Content-Disposition: attachment`) del archivo CSV con **exactamente las `3` columnas de la plantilla de Millennium**:
`codigo_cliente,fecha_corte,probabilidad`

### C. `GET /api/hallazgos`
Devuelve los hallazgos estadísticos e inferenciales verificados del estudio (`498` contratos, `3,481` cuotas, `30,378` días GPS) y las recomendaciones concretas para mejorar el producto de *leasing* y la operación:
* `muestra_analizada`: métricas globales de la base y ventana de validación (`train <= 41`, validación en `semanas 42-43`).
* `hallazgos_estadisticos`: lista de `6` tarjetas (`id`, `categoria`, `titulo`, `dato_estadistico`, `interpretacion`, `mejora_leasing`).
* `cambios_estrategicos_operacion`: lista de `4` recomendaciones clave para Millennium.

---

## 2. Qué implementar en el frontend (`web/src/`)

1. **Agregar un helper en `web/src/api.js`:**
   * `obtenerEntregable()` -> `GET /api/entregable` (con respaldo calculado desde `demo.json` si la API no está levantada).
   * `urlDescargaEntregableCsv()` -> `'/api/entregable/csv'` (y en modo offline sin API, generar el Blob CSV en el navegador con `codigo_cliente,fecha_corte,probabilidad`).
   * `obtenerHallazgos()` -> `GET /api/hallazgos`.
2. **Crear una nueva vista/pestaña (sin alterar el diseño actual de Radar, Cola, Perfil o Conductor), por ejemplo `Entregable.jsx`:**
   * **Bloque 1 (Resumen estadístico):** tarjetas con `total_clientes`, `probabilidad_media`, `probabilidad_p90`, gráfico de barras con `histograma` y distribución `por_nivel`.
   * **Bloque 2 (Tabla del entregable):** buscador por `codigo_cliente`, filtro por `nivel_riesgo`, columnas `codigo_cliente`, `fecha_corte`, `probabilidad` y `nivel_riesgo`, más el botón **«Descargar CSV oficial»** apuntando a `/api/entregable/csv`.
   * **Bloque 3 (Hallazgos estadísticos y mejoras al leasing):** consumir `/api/hallazgos` para mostrar tarjetas con el dato estadístico, su lectura de negocio y la acción concreta para mejorar el *leasing* (día fijo de pago, comodín preventivo en lugar de fraccionamiento tardío, soporte técnico por batería baja, y carril preventivo para clientes al día).


---

## 3. Especificación de diseño UI/UX y arquitectura *frontend*

El objetivo del rediseño es que un evaluador o directivo entienda el valor financiero y operativo de la plataforma en menos de `60` segundos, con acabado de producto *fintech* real y separación clara de audiencias.

### 3.1. Principios de arquitectura e ingeniería visual
* **Base en sistemas de diseño y plantillas probadas:** priorizar componentes estandarizados (por ejemplo, bloques de *dashboard* financiero sobre Tailwind + primitivos accesibles o librerías maduras de gráficos como Recharts/ECharts/Visx) antes que maquetar controles complejos desde cero. Esto garantiza contraste WCAG, estados de carga/error consistentes y estabilidad visual.
* **Diseño *responsive* nativo (*mobile-first* a *desktop*):** grilla fluida (`375 px`, `768 px`, `1280 px+`) donde tablas anchas colapsen en tarjetas resumidas en móvil y los gráficos se reescalen sin desbordamiento horizontal.
* **Economía funcional (menos opciones, mayor contundencia):** consolidar la navegación en pocas vistas de alto impacto en lugar de dispersar micro-herramientas. Toda métrica o funcion secundaria debe vivir dentro de un flujo principal o revelarse bajo demanda (*progressive disclosure*).

### 3.2. Flujo narrativo de la vista principal (Perspectiva Negocio / Cobranzas)
1. **Apertura (*Above the Fold*): el Radar como gancho visual.**
   * Pantalla inicial limpia con el radar de riesgo de la cartera, los `3` KPIs ejecutivos de primera lectura (`82.9 %` efectividad en Top `20 %`, `+35.3 %` detección en clientes al día, `>= 7` días de anticipación) y acceso directo al caso prioritario.
2. **Despliegue progresivo por *scroll* y navegación selectiva:**
   * Usar transiciones suaves al hacer *scroll* (aparición gradual con desplazamiento sutil y *fade/blur* ligero respetando `prefers-reduced-motion`) para revelar los bloques estratégicos sin saturar la primera vista, complementado con una barra superior o lateral ligera según la profundidad del módulo.
3. **Módulo de detalle accionable (Informe del cliente + Acuerdos):**
   * Al seleccionar un contrato desde el radar o la cola, mostrar en panel lateral o ficha dedicada: causas operativas traducidas a negocio (sin coordenadas privadas, Ley 29733), historial de `28` días y flujo para registrar acuerdos o acciones de cobranza.
4. **Módulo «Conoce las estadísticas de tus taxistas» / «Hallazgos de tu negocio»:**
   * Redacción `100 %` ejecutiva (evitar jerga como *AUC*, *splines* o *z-score* en títulos; usar preguntas y respuestas de negocio).
   * Agrupar cada hallazgo con su explicación causal y su impacto en el *leasing* (consumiendo `/api/hallazgos`), combinando:
     * **Mapas coropléticos o de burbujas por macrozona agregada** (Callao/Oeste, Lima Norte, Centro, Sur, Este — nunca rutas individuales).
     * **Calendarios de riesgo y demanda** (domingos, feriados, víspera de vencimiento).
     * **Líneas de tiempo** (evolución de racha de pago y deterioro de batería/actividad antes de caer en mora).
     * **Gráficas comparativas** (barras, histogramas de distribución, gradientes en U de ritmo semanal).
   * Incluir una breve referencia a patrones probados de la industria *fintech* y microcrédito movilidad para respaldar el enfoque preventivo.
5. **Módulo de entregable oficial (`/api/entregable` y `/api/entregable/csv`):**
   * Vista limpia para auditoría con tarjetas resumen, histograma de riesgo, tabla filtrable de clientes y descarga en un clic del CSV oficial (`codigo_cliente,fecha_corte,probabilidad`).

### 3.3. Separación estricta de la Perspectiva del Conductor
* Mantener la **experiencia móvil del conductor** (meta semanal, comodines, programa «Dueño puntual», nota de voz neural) completamente desacoplada del menú operativo de cobranzas mediante un selector de rol dedicado o ruta/barra independiente, evitando mezclar herramientas internas de riesgo con la interfaz del cliente final.


### 3.4. Lenguaje y narrativa de cada módulo (Perspectiva del empresario)
* **Tono natural, directo y libre de tecnicismos:** redactar siempre como un asesor de negocio hablando con la gerencia de Millennium, **priorizando en todo momento los términos y definiciones oficiales de la hoja `Definiciones` del Excel** (*atraso de 7 o más días*, *primer atraso*, *fecha esperada*, *cuota completada*, *Fraccionada (acuerdo de pago)*, *Refinanciada*, *sin reportes GPS*). Evitar términos académicos o de ingeniería (*AUC*, *PR-AUC*, *splines*, *z-score*, *CatBoost*, *XGBoost*, *rolling-origin*) en textos visibles de la interfaz; traducirlos a conceptos cotidianos (*efectividad en el cupo*, *variación frente a su ritmo habitual*, *desgaste de batería*).
* **Estructura obligatoria en cada herramienta o tarjeta de módulo (Problema → Solución con dato real → Impacto):**
  1. **Qué problema resuelve:** enunciar en una frase corta el dolor operativo real (por ejemplo, *«Llamar tarde a clientes que venían al día»* o *«Desperdiciar llamadas en falsas alarmas»*).
  2. **Cómo lo soluciona con métricas reales:** mostrar la regla o señal medida directamente en los datos de Millennium (por ejemplo, *«Priorizamos el 20 % semanal con 82.9 % de acierto real»* o *«Detectamos +35.3 % más caídas tempranas en clientes al día»*).
  3. **Qué impacto genera en el negocio:** cerrar con el beneficio tangible para finanzas, cobranzas o retención (por ejemplo, *«Rescata ~18 contratos adicionales al mes sin contratar más gestores»*).


### 3.5. Homogeneidad estructural dentro de cada categoría
* **Misma plantilla para elementos de una misma categoría:** toda colección repetida (hallazgos de negocio, tarjetas de KPIs, casos de éxito externos, medidas preventivas o fichas de acción) debe compartir exactamente la misma estructura visual, orden de campos, jerarquía tipográfica y extensión aproximada para permitir lectura comparativa inmediata.
* **Formato estándar para referentes o sistemas similares exitosos:** cada caso de inspiración presentado en la interfaz debe seguir invariablemente los mismos cuatro bloques:
  1. **Qué elemento exitoso se tomó** (mecanismo concreto del sistema referente).
  2. **Cómo se implementó en nuestra solución** (módulo o regla específica dentro de Millennium).
  3. **Por qué aplica a este negocio** (sustento en el comportamiento real del taxista o del *leasing*).
  4. **Impacto resultante** (efecto medido o esperado en mora, recuperación o retención).


### 3.6. Enfoque MVP demostrativo (priorizar claridad sobre complejidad de *studio*)
* **Es un MVP de alto impacto, no un software CAD, *workspace* ni *studio* de producción:** evitar paneles saturados con decenas de filtros granulares, configuradores técnicos ocultos, tablas de 20 columnas o flujos administrativos complejos.
* **Hilo conductor obligatorio en toda la experiencia:** cada pantalla y transición debe reforzar la narrativa **Problema → Solución → Fundamento en datos reales → Impacto en el negocio**, manteniendo al usuario enfocado en el concepto central y las soluciones principales de **Compa**.
* **Regla de poda funcional:** si una función muy particular compite por atención o dificulta que un evaluador entienda el proyecto en una visita breve, debe ocultarse en un nivel secundario (*progressive disclosure* en panel lateral o modal) o omitirse del flujo principal.

---

## 4. Pautas integrales de diseño UI/UX e integración *frontend*

Para garantizar una interfaz sólida, coherente y lista para evaluación en vivo:

1. **Jerarquía visual y densidad controlada:**
   * Un único foco principal por sección, máximo `3–4` niveles tipográficos claros y espacio en blanco suficiente para que los KPIs y gráficos respiren.
   * Usar títulos orientados a acción o decisión (*«Dónde actuar primero esta semana»*) en lugar de etiquetas genéricas.
2. **Semántica de color y consistencia de datos:**
   * Mantener una paleta base sobria (estilo banca/fintech) y reservar los colores semánticos (rojo, ámbar, verde) **exclusivamente** para comunicar nivel de riesgo o estado del caso.
   * Formatear todas las cifras de manera uniforme (`82.9 %`, probabilidades con `0–100 %` o `4` decimales en tabla oficial, fechas cortas legibles) y alinear números a la derecha en tablas.
3. **Estados completos del sistema y resiliencia en vivo:**
   * Implementar estados de carga (*skeletons* suaves), estados vacíos informativos (*«No hay contratos en este filtro»*) y manejo elegante de errores sin pantallas en blanco.
   * Mantener respaldo automático (`demo.json` / cálculo local) cuando la API no esté levantada, de modo que la demostración nunca falle ante el jurado.
4. **Interacción fluida, accesibilidad y soporte multi-dispositivo:**
   * Animaciones breves y sutiles (`150–250 ms`) para guiar la vista en *scroll* o apertura de fichas, respetando `prefers-reduced-motion`.
   * Contraste mínimo WCAG AA, foco visible para navegación por teclado, botones con área táctil cómoda (`>= 40 px`) y prueba obligatoria en escritorio/proyector (`1280×720`) y móvil (`375×812`) sin desbordamiento horizontal.
5. ***Checklist* de verificación antes de entregar el *frontend*:**
   * [ ] `npm run build` compila sin errores ni advertencias críticas.
   * [ ] Cero errores en consola del navegador tanto conectado a la API como en modo respaldo estático.
   * [ ] Las vistas de **Negocio / Cobranzas** y **Conductor** están claramente separadas.
   * [ ] `GET /api/entregable`, `GET /api/entregable/csv` y `GET /api/hallazgos` cargan correctamente y permiten descargar el CSV exacto (`codigo_cliente,fecha_corte,probabilidad`).
   * [ ] Cada módulo visible comunica **Problema → Solución → Fundamento → Impacto** en lenguaje natural de negocio.
