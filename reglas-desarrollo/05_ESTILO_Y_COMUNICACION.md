# Guía transversal de estilo y comunicación

Estas pautas aplican a todo el proyecto, incluyendo documentación, código, interfaz de usuario, reportes, presentación y *speech*. En todos los casos se siguen las normas de `estilo-espanol` y se mantiene un lenguaje simple, intuitivo y natural.

---

## 1. Principios generales de redacción

* Se prohíbe incluir metatexto o referencias a instrucciones internas y técnicas de elaboración dentro de los entregables, títulos de gráficos, interfaces o documentos (por ejemplo, frases artificiales como «violín dividido», «lectura directa del espacio 3D» o descripciones de cómo se pidió el gráfico). Todo texto debe sostenerse por sí mismo de forma natural.
* Se evita adornar textos simples con caracteres o símbolos ASCII innecesarios.
* Se evita abusar de paréntesis, sobreexplicaciones y cadenas largas de adjetivos.
* Se prioriza el uso de conectores para hilar las frases con fluidez y claridad.

---

## 2. Registro según audiencia

| Audiencia / contexto | Tono y estilo requerido |
| :--- | :--- |
| **Textos de rutina y generales** | Lenguaje simple, intuitivo y natural en introducciones, resúmenes, biografías y mensajes cortos. |
| **Desarrollo e investigación** | Estilo técnico y preciso entre desarrolladores e investigadores, pero sin perder la claridad intuitiva. |
| **Usuario taxista (conductor)** | Trato muy simple, sencillo, natural y amigable. |
| **Administrador y discurso de negocio** | Vocabulario propio del sector financiero y del leasing en el panel operativo, la presentación y el *speech*, sin resultar rimbombante. |


---

## 3. Prioridad de terminología oficial del Excel

* En toda la interfaz, reportes, reglas de negocio y discursos de presentación se deben priorizar siempre los **términos y definiciones oficiales** de la hoja `Definiciones` de `millennium-cuotas-y-pagos-1nov.xlsx` sobre sinónimos genéricos:
  * **Atraso de 7 o más días** / **primer atraso** (antes que «mora» o «mora nueva»).
  * **Fecha esperada (vigente)** y **fecha de corte** (`1 de noviembre de 2026`).
  * **Cuota completada**, **cuota con pagos pero no completada**, **Fraccionada (acuerdo de pago)** y **Refinanciada** (que no debe tratarse como impaga).
  * **Recorrido sin reportes GPS**: nunca interpretarlo como cero kilómetros ni batería dañada (voltaje `0` = equipo sin lectura).
