// Hallazgos del análisis de datos de Millennium (Bloque 1). Solo cifras agregadas, tomadas de
// analisis-data/RESUMEN_EJECUTIVO_ANALISIS.md, analisis-data/resultados/*.md y
// presentacion/INDICADORES_IMPACTO_FINANCIERO.md. Ninguna cifra identifica a un conductor.

export const ALCANCE = {
  contratos: 498,
  cuotas: 3481,
  diasGps: 30378,
  tasaBase: 20.53,
  validacion: 'Evaluado sobre 994 cuotas con vencimiento del 12 al 25 de octubre (232 atrasos observados), usando únicamente pagos y telemetría anteriores al vencimiento de cada cuota (modelo entrenado hasta el 11 de octubre).',
}

// Titulares de impacto del modelo y del motor de cobranza.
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
    cifra: '67.6%',
    delta: '+35.3%',
    titulo: 'Primeros atrasos detectados en clientes al día',
    compa: { valor: 67.6, texto: '23 de 34' },
    base: { etiqueta: 'Solo pagos', valor: 50.0, texto: '17 de 34' },
    cierre: 'Anticipa la caída de buenos pagadores donde el historial financiero aún no ve riesgo.',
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
    cifra: '89.0%',
    delta: '+7.2%',
    titulo: 'Acierto en el cupo prioritario de la semana más reciente',
    compa: { valor: 89.0, texto: '89 de 100' },
    base: { etiqueta: 'Solo pagos', valor: 83.0, texto: '83 de 100' },
    cierre: 'Casi 9 de cada 10 alertas acertadas en la semana 43, superando al modelo de solo pagos.',
  },
]

// Comparación de tasa de atraso de 7 o más días entre el grupo con la señal y su referencia.
export const COMPARACIONES = [
  {
    id: 'primer-abono', dominio: 'Pagos', titulo: 'Demora habitual al primer abono', factor: '19.5× riesgo',
    riesgo: { etiqueta: 'Más de 5 días de demora', tasa: 76.1 }, referencia: { etiqueta: 'Paga a tiempo', tasa: 3.9 },
    lectura: 'Quienes suelen demorar más de 5 días en su primer abono alcanzan 76.1% de atraso frente al 3.9% de quienes pagan a tiempo. Es el grupo con mayor recurrencia en toda la cartera.',
    compa: 'Dar atención prioritaria a este perfil con un recordatorio amable 48 horas antes de su fecha esperada, confirmar su intención de pago y acercarle canales rápidos, evitando que el primer abono se siga postergando.',
  },
  {
    id: 'km', dominio: 'GPS', titulo: 'Caída mayor a 20 km al día frente a su promedio', factor: '1.8× riesgo',
    riesgo: { etiqueta: 'Bajó su ritmo', tasa: 31.6, n: 526 }, referencia: { etiqueta: 'Mantiene su ritmo', tasa: 17.9, n: 2409 },
    lectura: 'Quienes reducen su recorrido en más de 20 km al día registran 31.6% de atraso, frente al 17.9% de quienes mantienen su kilometraje habitual. Esta baja suele ocurrir por días de poca demanda, algún problema de salud o una parada inesperada del vehículo.',
    compa: 'Consultar de forma cercana si tuvo algún imprevisto personal o de ruta, activar el beneficio médico o de asistencia de Lizzo para amortiguar costos de tiempo y dinero, y acordar un respiro temporal para que recupere su ritmo sin caer en atraso.',
  },
  {
    id: 'madrugada', dominio: 'GPS', titulo: 'Operación en turno de madrugada', factor: '2.0× riesgo',
    riesgo: { etiqueta: 'Jornada frecuente de madrugada', tasa: 24.4, n: 790 }, referencia: { etiqueta: 'Jornada ocasional de madrugada', tasa: 12.2, n: 892 },
    lectura: 'Quienes operan con frecuencia de madrugada duplican el atraso frente a quienes trabajan de día, pasando de 12.2% a 24.4%. Muchas veces el conductor alarga la noche porque no alcanzó su meta del día y acumula cansancio.',
    compa: 'Respetar sus horas de descanso evitando llamadas en la mañana, orientarlo hacia jornadas diurnas con mejor demanda y menos desgaste para que no dependa de trasnochar para juntar la cuota.',
  },
  {
    id: 'feriados', dominio: 'GPS', titulo: 'Actividad en feriados', factor: '1.4× riesgo',
    riesgo: { etiqueta: 'Baja actividad en feriados', tasa: 30.7, n: 254 }, referencia: { etiqueta: 'Alta actividad en feriados', tasa: 21.2, n: 340 },
    lectura: 'Quienes trabajan poco en feriados registran 30.7% de atraso frente a 21.2% de quienes aprovechan esas fechas. Al ser días festivos y de descanso, también aumentan los gastos familiares de temporada y queda menos margen para la cuota.',
    compa: 'Avisar con anticipación los días de alta demanda, ofrecer descuentos en combustible para aprovecharlos y premiar a los puntuales con bonos o regalos de temporada, evitando que cubran esos gastos con su propia ganancia.',
  },
  {
    id: 'bateria', dominio: 'Vehículo', titulo: 'Batería principal bajo 10.5 V', factor: '1.5× riesgo',
    riesgo: { etiqueta: 'Con caídas de voltaje', tasa: 27.4 }, referencia: { etiqueta: 'Batería sana sobre 12 V', tasa: 18.2 },
    lectura: 'Las caídas bajo 10.5 V suben el atraso de 18.2% a 27.4%, y un valor en 0 V apunta a falla o desconexión del sensor. Bajar de 10.5 V ya es un nivel crítico que daña la batería y puede dejar al conductor sin vehículo antes de pagar.',
    compa: 'Activar una alerta preventiva apenas baje del umbral seguro de 11.5 V, derivarlo a revisión eléctrica antes de una avería crítica, y evitar que quede varado sin poder trabajar ni cubrir su cuota.',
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
