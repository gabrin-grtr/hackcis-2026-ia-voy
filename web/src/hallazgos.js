// Hallazgos del análisis de datos de Millennium (Bloque 1). Solo cifras agregadas, tomadas de
// analisis-data/RESUMEN_EJECUTIVO_ANALISIS.md, analisis-data/resultados/*.md y
// presentacion/INDICADORES_IMPACTO_FINANCIERO.md. Ninguna cifra identifica a un conductor.

export const ALCANCE = {
  contratos: 498,
  cuotas: 3481,
  diasGps: 30378,
  tasaBase: 20.53,
  validacion: 'Evaluación sobre 994 cuotas vencidas del 12 al 25 de octubre, utilizando únicamente pagos y telemetría previos al vencimiento.',
}

// Titulares de impacto del modelo y del motor de cobranza, emparejados por dimensión (5 filas × 2 columnas).
export const IMPACTO = [
  {
    cifra: '71.1%',
    delta: '+5.8%',
    titulo: 'Atrasos futuros capturados en el 20% del cupo prioritario',
    compa: { valor: 71.1, texto: '165 de 232' },
    base: { etiqueta: 'Solo pagos', valor: 67.2, texto: '156 de 232' },
    cierre: 'Rescata 9 contratos más cada quincena sin ampliar tu equipo de cobranzas.',
  },
  {
    cifra: '82.9%',
    delta: '+5.7%',
    titulo: 'Efectividad en cada contacto del cupo prioritario',
    compa: { valor: 82.9, texto: '165 de 199' },
    base: { etiqueta: 'Solo pagos', valor: 78.4, texto: '156 de 199' },
    cierre: 'Más de 8 de cada 10 gestiones van a un atraso real, elevando el retorno de cada llamada.',
  },
  {
    cifra: '17.1%',
    delta: '−20.9%',
    titulo: 'Alertas en falso dentro del cupo prioritario',
    compa: { valor: 17.1, texto: '34 falsas' },
    base: { etiqueta: 'Solo pagos', valor: 21.6, texto: '43 falsas' },
    cierre: 'Evita 9 alertas innecesarias por quincena y libera horas de gestión para casos reales.',
  },
  {
    cifra: '8.4%',
    delta: '−11.8%',
    titulo: 'Atraso residual fuera del 20% del cupo prioritario',
    compa: { valor: 8.4, texto: '67 fugas' },
    base: { etiqueta: 'Solo pagos', valor: 9.6, texto: '76 fugas' },
    cierre: 'Reduce las fugas fuera del 20% del cupo prioritario que recibe alertas.',
  },
  {
    cifra: '79.1%',
    delta: '+10.1%',
    titulo: 'Atrasos anticipados en clientes al día al corte',
    compa: { valor: 79.1, texto: '87 de 110' },
    base: { etiqueta: 'Solo pagos', valor: 71.8, texto: '79 de 110' },
    cierre: 'Detecta 8 atrasos más en contratos que llegaban con su cuota previa cumplida.',
  },
  {
    cifra: '67.6%',
    delta: '+35.3%',
    titulo: 'Primeros atrasos en clientes sin historial previo',
    compa: { valor: 67.6, texto: '23 de 34' },
    base: { etiqueta: 'Solo pagos', valor: 50.0, texto: '17 de 34' },
    cierre: 'Anticipa la primera mora absoluta en buenos pagadores que nunca se habían atrasado.',
  },
  {
    cifra: '77.8%',
    delta: '+6.5%',
    titulo: 'Mejora por incorporar telemetría semanal fresca',
    compa: { valor: 77.8, texto: '49 de 63' },
    base: { etiqueta: 'GPS anterior', valor: 73.0, texto: '46 de 63' },
    cierre: 'Actualizar los recorridos GPS antes de cada cuota mejora la captura oportuna en clientes al día.',
  },
  {
    cifra: '89.0%',
    delta: '+7.2%',
    titulo: 'Acierto en el cupo prioritario de la semana más reciente',
    compa: { valor: 89.0, texto: '89 de 100' },
    base: { etiqueta: 'Solo pagos', valor: 83.0, texto: '83 de 100' },
    cierre: 'Casi 9 de cada 10 alertas acertadas en la semana 43, superando al modelo de solo pagos.',
  },
  {
    cifra: '98.3%',
    delta: 'Sin llamada',
    titulo: 'Certeza de pago en 3 días o menos sin gestión humana',
    compa: { valor: 98.3, texto: 'Cumple solo' },
    base: { etiqueta: 'Promedio cartera', valor: 66.8, texto: '66.8% cartera' },
    cierre: 'Libera capacidad del equipo al evitar llamadas en conductores que se regularizan por cuenta propia.',
  },
  {
    cifra: '1.1 días',
    delta: '−43.5%',
    titulo: 'Error medio al proyectar la fecha real de pago',
    compa: { valor: 36.0, texto: '1.1 días al día' },
    base: { etiqueta: 'Cartera total', valor: 64.0, texto: '1.9 días total' },
    cierre: 'Permite proyectar el flujo de caja semanal con una desviación media cercana a un día en clientes al día.',
  },
]

// Comparación de tasa de atraso de 7 o más días entre el grupo con la señal y su referencia.
export const COMPARACIONES = [
  {
    id: 'primer-abono', dominio: 'Pagos', titulo: 'Demora habitual al primer abono', factor: '19.5× riesgo',
    riesgo: { etiqueta: 'Más de 5 días de demora', tasa: 76.1 }, referencia: { etiqueta: 'Paga a tiempo', tasa: 3.9 },
    lectura: 'Quienes suelen demorar más de 5 días en su primer abono alcanzan 76.1% de atraso frente al 3.9% de quienes pagan a tiempo. Es el grupo con mayor recurrencia en toda la cartera.',
    compa: 'Dar atención prioritaria a este perfil con un recordatorio amable 48 horas antes de su fecha esperada, confirmar su intención de pago y acercarle canales rápidos, evitando que el primer abono se siga postergando.',
    mvp: {
      vista: 'casos',
      ancla: 'ficha-gestion',
      criterio: 'primer_abono',
      boton: 'Probar gestión en Casos',
      guia: 'Panel de gestión del asesor: se seleccionó un caso con demora previa para que pruebes el guion preventivo y su aprobación.',
    },
  },
  {
    id: 'km', dominio: 'GPS', titulo: 'Caída mayor a 20 km al día frente a su promedio', factor: '1.8× riesgo',
    riesgo: { etiqueta: 'Bajó su ritmo', tasa: 31.6, n: 526 }, referencia: { etiqueta: 'Mantiene su ritmo', tasa: 17.9, n: 2409 },
    lectura: 'Quienes reducen su recorrido en más de 20 km al día registran 31.6% de atraso, frente al 17.9% de quienes mantienen su kilometraje habitual. Esta baja suele ocurrir por días de poca demanda, algún problema de salud o una parada inesperada del vehículo.',
    compa: 'Consultar de forma cercana si tuvo algún imprevisto personal o de ruta, activar el beneficio médico o de asistencia de Lizzo para amortiguar costos de tiempo y dinero, y acordar un respiro temporal para que recupere su ritmo sin caer en atraso.',
    mvp: null,
  },
  {
    id: 'madrugada', dominio: 'GPS', titulo: 'Operación en turno de madrugada', factor: '2.0× riesgo',
    riesgo: { etiqueta: 'Jornada frecuente de madrugada', tasa: 24.4, n: 790 }, referencia: { etiqueta: 'Jornada ocasional de madrugada', tasa: 12.2, n: 892 },
    lectura: 'Quienes operan con frecuencia de madrugada duplican el atraso frente a quienes trabajan de día, pasando de 12.2% a 24.4%. Muchas veces el conductor alarga la noche porque no alcanzó su meta del día y acumula cansancio.',
    compa: 'Respetar sus horas de descanso evitando llamadas en la mañana, orientarlo hacia jornadas diurnas con mejor demanda y menos desgaste para que no dependa de trasnochar para juntar la cuota.',
    mvp: null,
  },
  {
    id: 'feriados', dominio: 'GPS', titulo: 'Actividad en feriados', factor: '1.4× riesgo',
    riesgo: { etiqueta: 'Baja actividad en feriados', tasa: 30.7, n: 254 }, referencia: { etiqueta: 'Alta actividad en feriados', tasa: 21.2, n: 340 },
    lectura: 'Quienes trabajan poco en feriados registran 30.7% de atraso frente a 21.2% de quienes aprovechan esas fechas. Al ser días festivos y de descanso, también aumentan los gastos familiares de temporada y queda menos margen para la cuota.',
    compa: 'Avisar con anticipación los días de alta demanda, ofrecer descuentos en combustible para aprovecharlos y premiar a los puntuales con bonos o regalos de temporada, evitando que cubran esos gastos con su propia ganancia.',
    mvp: {
      vista: 'lizzo',
      ancla: 'lizzo-niveles',
      boton: 'Ver beneficios en Lizzo+',
      guia: 'Niveles y beneficios de Lizzo+: muestra los beneficios oficiales de Go, Top y Vip y cómo Compa acompaña el cumplimiento del ciclo.',
    },
  },
  {
    id: 'bateria', dominio: 'Vehículo', titulo: 'Batería principal bajo 10.5 V', factor: '1.5× riesgo',
    riesgo: { etiqueta: 'Con caídas de voltaje', tasa: 27.4 }, referencia: { etiqueta: 'Batería sana sobre 12 V', tasa: 18.2 },
    lectura: 'Las caídas bajo 10.5 V suben el atraso de 18.2% a 27.4%, y un valor en 0 V apunta a falla o desconexión del sensor. Bajar de 10.5 V ya es un nivel crítico que daña la batería y puede dejar al conductor sin vehículo antes de pagar.',
    compa: 'Activar una alerta preventiva apenas baje del umbral seguro de 11.5 V, derivarlo a revisión eléctrica antes de una avería crítica, y evitar que quede varado sin poder trabajar ni cubrir su cuota.',
    mvp: {
      vista: 'casos',
      ancla: 'ficha-protocolo',
      criterio: 'taller',
      boton: 'Ver en Casos',
      guia: 'Sugerencia de soporte técnico: se seleccionó automáticamente una unidad con derivación a taller antes de gestionar cobranza.',
    },
  },
  {
    id: 'fraccionado', dominio: 'Pagos', titulo: 'Cuota fraccionada en acuerdo de pago', factor: '4.2× riesgo',
    riesgo: { etiqueta: 'Con acuerdo fraccionado', tasa: 85.34 }, referencia: { etiqueta: 'Toda la cartera', tasa: 20.53 },
    lectura: 'El 85.3% de las cuotas bajo acuerdo fraccionado terminan en atraso de 7 o más días frente al 20.5% general. Cuando el fraccionamiento llega tarde, el conductor ya acumula deuda y le cuesta cubrir varias partes juntas.',
    compa: 'Reemplazar el fraccionamiento tardío por facilidades preventivas antes de la fecha esperada, dividir el saldo en metas alcanzables y acompañar cada abono paso a paso para evitar que se acumulen cuotas sin completar.',
  },
]

// Tasa de atraso por macro-zona de operación.
export const ZONAS = [
  { zona: 'Callao y Oeste', tasa: 25.1 },
  { zona: 'Lima Norte', tasa: 23.6 },
  { zona: 'Lima Centro', tasa: 19.8 },
  { zona: 'Lima Sur', tasa: 18.5 },
  { zona: 'Lima Este', tasa: 17.1 },
]
export const CAMBIO_ZONA = 'Cambiar bruscamente de zonas habituales en la última semana aumenta la probabilidad de atraso: suele reflejar a un conductor buscando lugares con mejor demanda por apuro para cumplir su cuota, lo que además consume más combustible.'

// Alertas tempranas para quien venía sin atrasos previos.
export const AL_DIA = [
  {
    titulo: 'Caída de kilometraje antes de la fecha esperada',
    etiquetaRiesgo: 'Con caída previa',
    riesgo: 12.5,
    etiquetaRef: 'Ritmo habitual',
    referencia: 8.3,
  },
  {
    titulo: 'Batería baja durante 3 o más días',
    etiquetaRiesgo: 'Con batería baja',
    riesgo: 13.0,
    etiquetaRef: 'Voltaje normal',
    referencia: 8.4,
  },
]

// Comparación de modelos del Bloque 1 bajo corte estricto (entrenamiento <= semana 41, evaluación semanas 42 y 43).
export const MODELOS_BLOQUE1 = [
  { modelo: 'Solo historial de pagos (5 variables)', capturas: '156 / 232', efectividad: 78.4 },
  { modelo: 'Estadístico no lineal (Splines, 15 variables)', capturas: '156 / 232', efectividad: 78.4 },
  { modelo: 'Estadístico lineal con GPS (15 variables)', capturas: '162 / 232', efectividad: 81.4 },
  { modelo: 'Ensamble robusto (CatBoost + XGBoost)', capturas: '164 / 232', efectividad: 82.4 },
  { modelo: 'Modelo final con especialista al día', capturas: '165 / 232', efectividad: 82.9 },
]

export const DESCARTADAS = [
  'Frenadas y aceleraciones de día: reflejan el tráfico de Lima, no el atraso.',
  'Días de la semana sueltos: solo domingos y feriados mostraron diferencia.',
  'Cortes aislados de señal GPS: responden a cobertura, no a inactividad.',
  'Firma de evasión de señal y variabilidad del kilometraje: no mostraron relación consistente con el atraso.',
]

export const MITOS_Y_DESCARTES = [
  {
    id: 'conduccion-brusca',
    etiqueta: 'Manejo diurno',
    mito: 'Frenadas, aceleraciones y giros bruscos de día',
    realidad: 'En Lima responden al tráfico urbano y no distinguen a quién se va a atrasar.',
    decision: 'Descartada como alerta de cobranza en horario diurno.',
  },
  {
    id: 'evasion-cortes',
    etiqueta: 'Señal GPS',
    mito: 'Cortes breves de señal o supuesta evasión',
    realidad: 'Los silencios aislados suelen deberse a zonas de baja cobertura y no a ocultamiento intencional.',
    decision: 'No dispara alertas de riesgo ni fricción innecesaria con el conductor.',
  },
  {
    id: 'dias-sueltos',
    etiqueta: 'Calendario',
    mito: 'Recorrido de lunes a sábado por día suelto',
    realidad: 'Un día flojo entre semana se compensa en otros; solo domingos y feriados marcan diferencia real.',
    decision: 'Se mide el ritmo semanal acumulado y los días clave de demanda.',
  },
  {
    id: 'falla-aislada',
    etiqueta: 'Telemetría técnica',
    mito: 'Alertas técnicas aisladas en la última semana',
    realidad: 'También aparecen con frecuencia en clientes puntuales y por sí solas no predicen impago.',
    decision: 'Sirven solo para derivar a taller cuando ya existe riesgo confirmado.',
  },
  {
    id: 'variabilidad-diaria',
    etiqueta: 'Ritmo diario',
    mito: 'Variabilidad normal del kilometraje día a día',
    realidad: 'Alternar días altos y bajos es propio del taxi y no afecta la cuota mientras se sostenga el promedio.',
    decision: 'Solo se alerta cuando la caída frente al promedio habitual es sostenida.',
  },
]

// Hallazgos operativos sobre el comportamiento de pagos y telemetría de la flota.
export const NUEVAS_RELACIONES = [
  {
    id: 'fraccionamiento-temprano',
    tipo: 'lollipop',
    dominio: 'Pagos',
    factor: '16× menos mora',
    titulo: 'Fraccionar antes del día 7 evita la reincidencia',
    lectura:
      'Cuando el fraccionamiento se otorga antes de cumplir una semana de atraso, casi todos los conductores cumplen su siguiente cuota; la reincidencia cae a 3% frente a 55% cuando se fracciona tarde.',
    compa:
      'Ofrecer fraccionamiento preventivo apenas aparezca alerta temprana, antes de llegar al séptimo día de atraso.',
    mvp: {
      vista: 'casos',
      ancla: 'ficha-protocolo',
      criterio: 'fraccionamiento',
      boton: 'Probar en Casos',
      guia: 'Sugerencia de fraccionamiento: se seleccionó un caso con recomendación de Fraccionamiento temprano antes del día 7.',
    },
    serie: [
      { etiqueta: 'Fraccionado antes del día 7', valor: 3, tono: 'positivo' },
      { etiqueta: 'Fraccionado después del día 7', valor: 55, tono: 'riesgo' },
      { etiqueta: 'Sin fraccionar', valor: 79, tono: 'critico' },
    ],
  },
  {
    id: 'punto-quiebre',
    tipo: 'curva',
    dominio: 'Pagos',
    factor: 'Salto en días 4–6',
    titulo: 'El punto de quiebre ocurre entre el cuarto y sexto día',
    lectura:
      'Quienes se atrasan de 1 a 3 días suelen regularizarse solos sin gestión humana. A partir del cuarto día el riesgo se multiplica por cuatro y requiere contacto inmediato.',
    compa:
      'Evitar llamadas en los primeros 3 días de atraso y concentrar al equipo antes de que el cliente cruce al cuarto día.',
    mvp: {
      vista: 'casos',
      ancla: 'ficha-protocolo',
      criterio: 'dia_4',
      boton: 'Probar en Casos',
      guia: 'Sugerencia al día 4: se seleccionó un caso con recomendación de Recordatorio día 4 antes del punto de quiebre.',
    },
    serie: [
      { etiqueta: 'Al día', valor: 4 },
      { etiqueta: '1–3 días', valor: 7 },
      { etiqueta: '4–6 días', valor: 29 },
      { etiqueta: '7+ días', valor: 75 },
    ],
  },
  {
    id: 'esfuerzo-vispera',
    tipo: 'donut',
    dominio: 'GPS',
    factor: '45% recupera · 55% no',
    titulo: 'Pocas unidades logran compensar una caída en víspera de pago',
    lectura:
      'De las unidades que bajan su ritmo al inicio de la semana, 45% logra recuperarlo en los últimos tres días y 55% no lo consigue. En quienes no recuperan, la mora sube a 21% frente a 13% en quienes sí compensan.',
    compa:
      'Enviar una meta diaria simple a mitad de semana; si no reacciona en 48 horas, ofrecer un acuerdo preventivo.',
    mvp: {
      vista: 'celular',
      ancla: 'celular-meta-semanal',
      pestana: 'vehiculo',
      criterio: 'vispera',
      boton: 'Probar en Celular',
      guia: 'Meta semanal del vehículo: muestra al conductor cuánto lleva abonado en la semana, su cuota objetivo y el abono diario sugerido.',
    },
    recuperaPct: 45,
    moraRecupera: 13,
    moraNoRecupera: 21,
  },
  {
    id: 'cascada-noviembre',
    tipo: 'pendiente',
    dominio: 'GPS',
    factor: 'Efecto cascada',
    titulo: 'Una baja de actividad en la primera semana arrastra la cuota siguiente',
    lectura:
      'Las unidades al día que redujeron su kilometraje en la primera semana de noviembre aumentaron casi cinco veces más su riesgo hacia la segunda cuota frente a las que mantuvieron su ritmo.',
    compa:
      'Priorizar el acompañamiento preventivo en las unidades con caída reciente antes del próximo vencimiento.',
    mvp: {
      vista: 'casos',
      ancla: 'ficha-comparativa-cuotas',
      criterio: 'dos_cuotas',
      boton: 'Probar en Casos',
      guia: 'Comparativa de las dos cuotas: se seleccionó un cliente con dos cuotas próximas para mostrar la evolución de riesgo entre la primera y la segunda.',
    },
    caidaDelta: 3.6,
    estableDelta: 0.8,
  },
]

// Agrupación temática de los hallazgos para una lectura progresiva de causa, efecto y acción.
export const BLOQUES_HALLAZGOS = [
  {
    id: 'dinamica-pago',
    titulo: 'Dinámica de pago y momento de intervención',
    subtitulo: 'Cuándo aparece la fricción, en qué día se multiplica el riesgo y por qué el fraccionamiento temprano cambia el resultado.',
    items: [
      { kind: 'comparacion', id: 'primer-abono' },
      { kind: 'nueva', id: 'punto-quiebre' },
      { kind: 'nueva', id: 'fraccionamiento-temprano' },
    ],
  },
  {
    id: 'ritmo-desgaste',
    titulo: 'Ritmo operativo y desgaste del conductor',
    subtitulo: 'Señales diarias de recorrido, horarios nocturnos y aprovechamiento de días clave.',
    items: [
      { kind: 'comparacion', id: 'km' },
      { kind: 'comparacion', id: 'madrugada' },
      { kind: 'comparacion', id: 'feriados' },
    ],
  },
  {
    id: 'arrastre-semanal',
    titulo: 'Evolución semanal y efecto arrastre',
    subtitulo: 'Qué ocurre dentro de la semana tras una caída inicial y cómo impacta la cuota siguiente.',
    items: [
      { kind: 'nueva', id: 'esfuerzo-vispera' },
      { kind: 'nueva', id: 'cascada-noviembre' },
    ],
  },
  {
    id: 'activo-territorio',
    titulo: 'Salud del activo, territorio y prevención temprana',
    subtitulo: 'Fallas eléctricas, zonas de mayor riesgo y alertas tempranas en clientes al día.',
    items: [
      { kind: 'comparacion', id: 'bateria' },
      { kind: 'zonas' },
      { kind: 'alDia' },
    ],
  },
]
export const PAGINA_RESULTADOS = {
  insignia: 'Millennium · Lizzo',
  tituloInicio: 'Resultados e impacto',
  tituloResalte: 'en el negocio',
  bajada: 'Predicciones listas para cobranza, efectividad real en la cartera y hallazgos operativos para tomar mejores decisiones de leasing.',
  navegacion: [
    ['resultados-entregable', 'Entregables oficiales'],
    ['resultados-impacto', 'Impacto en la operación'],
    ['resultados-hallazgos', 'Hallazgos del negocio'],
    ['resultados-descartes', 'Qué descartamos'],
  ],
  secciones: {
    entregables: {
      titulo: 'Entregables oficiales de predicción',
      texto: 'Comparativa entre la evaluación por contrato al corte y la proyección por cuota, con descarga CSV independiente.',
    },
    impacto: {
      titulo: 'Impacto en la operación',
      entrenamientoTitulo: 'Entrenamiento: hasta semana 41',
      entrenamientoSub: 'Hasta el 11 de octubre',
      evaluacionTitulo: 'Evaluación: semanas 42 y 43',
      evaluacionSub: 'Del 12 al 25 de octubre',
      chips: [
        ['994', 'cuotas evaluadas'],
        ['232', 'atrasos observados'],
        ['Corte estricto', 'previo al vencimiento'],
      ],
    },
    hallazgos: {
      titulo: 'Hallazgos que cambian la forma de cobrar',
      subtitulo: 'Patrones de pago y telemetría que orientan cuándo intervenir, qué canal usar y cómo proteger la cuota.',
      etiquetaAccion: 'Acción recomendada',
      zona: {
        dominio: 'GPS · Macrozonas',
        factor: '1.5× riesgo',
        titulo: 'Atraso por macrozona de operación',
        compa: 'Priorizar seguimiento preventivo en Callao, Oeste y Lima Norte, y detectar cambios bruscos de ruta.',
        mvp: null,
      },
      alDia: {
        dominio: 'GPS · Clientes al día',
        factor: '1.5× riesgo',
        titulo: 'Alerta temprana en clientes al día',
        lectura: 'En conductores que siempre pagaron a tiempo, el historial financiero aún no muestra señales; estas alertas permiten acompañar antes de su primer atraso.',
        compa: 'Activar soporte preventivo o revisión de batería antes de que el cliente al día acumule su primera mora.',
        mvp: {
          vista: 'prevencion',
          ancla: 'prevencion-distribucion',
          boton: 'Ver en Prevención',
          guia: 'Distribución operativa: muestra cómo Compa clasifica las cuotas al día entre silencio operativo, recordatorio día 4 y fraccionamiento.',
        },
      },
    },
    descartes: {
      insignia: 'Depuración de señales',
      titulo: 'Mitos y variables que descartamos',
      subtitulo: 'No todo dato GPS aporta a la predicción. Estas señales sugeridas no demostraron valor práctico y se excluyeron para evitar falsas alarmas.',
    },
  },
  entregables: {
    uno: {
      etiqueta: 'Entregable 1 · Por contrato',
      titulo: 'Corte al 1 de noviembre',
      descripcion: 'Probabilidad consolidada de atraso de 7 o más días por contrato, ordenada de mayor a menor riesgo.',
      nota: 'Evaluación integral de la cartera al cierre del 1 de noviembre.',
      textoBoton: 'Descargar CSV 1',
      buscarPlaceholder: 'Buscar código de cliente',
    },
    dos: {
      etiqueta: 'Entregable 2 · Por cuota',
      titulo: 'Cuotas del 2 al 15 de noviembre',
      descripcion: 'Riesgo de atraso por cuota para clientes al día al cierre de octubre.',
      nota: 'Incluye telemetría GPS hasta el 8 de noviembre; excluye contratos con mora previa.',
      textoBoton: 'Descargar CSV 2',
      buscarPlaceholder: 'Buscar cliente o cuota',
    },
  },
}
