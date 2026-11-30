// Hallazgos del análisis de datos de Millennium (Bloque 1). Solo cifras agregadas, tomadas de
// analisis-data/RESUMEN_EJECUTIVO_ANALISIS.md, analisis-data/resultados/*.md y
// presentacion/INDICADORES_IMPACTO_FINANCIERO.md. Ninguna cifra identifica a un conductor.

export const ALCANCE = {
  contratos: 498,
  cuotas: 3481,
  diasGps: 30378,
  tasaBase: 20.53,
  validacion: 'Validación ciega en las semanas 42 y 43 (994 cuotas, 232 atrasos reales), con el modelo entrenado hasta la semana 41.',
}

// Titulares de impacto del modelo y del motor de cobranza.
export const IMPACTO = [
  { cifra: '71.1 %', titulo: 'de la mora futura, contactando solo al 20 % de la cartera', detalle: '165 de 232 atrasos reales caen en el cupo prioritario: 3.56 veces lo que daría elegir al azar.' },
  { cifra: '8 de 10', titulo: 'contactos del cupo corresponden a un atraso real', detalle: '82.9 % de efectividad, frente al 23.3 % de tasa base.' },
  { cifra: '−20.9 %', titulo: 'llamadas en falso frente al modelo de solo pagos', detalle: 'Bajan de 43 a 34 en el cupo: 9 cupos quincenales libres para casos reales, sin más personal.' },
  { cifra: '+35.3 %', titulo: 'primeros atrasos detectados en clientes al día', detalle: 'Con el GPS suben de 17 a 23 de 34, donde el historial de pagos todavía no ve nada.' },
  { cifra: '4.4×', titulo: 'más precisión del carril preventivo sobre la tasa base', detalle: '25 % de los contactos preventivos iba a atrasarse, frente al 5.7 % de los clientes al día.' },
  { cifra: '0.91–0.94', titulo: 'AUC estable semana a semana', detalle: 'Semana 42: 0.914. Semana 43: 0.940. Sin degradación con el modelo congelado.' },
]

// Comparación de tasa de atraso (7 o más días) entre el grupo con la señal y su referencia.
export const COMPARACIONES = [
  {
    id: 'primer-abono', dominio: 'Pagos', titulo: 'Demora habitual al primer abono',
    riesgo: { etiqueta: 'Más de 5 días de demora', tasa: 76.1 }, referencia: { etiqueta: 'Paga a tiempo (0 días)', tasa: 3.9 },
    lectura: 'Es la señal más fuerte del historial: quien suele demorar su primer abono casi siempre termina en mora.',
    compa: 'Compa propone fijar un día de pago y recordarlo ese día.',
  },
  {
    id: 'km', dominio: 'GPS', titulo: 'Cae más de 20 km/día frente a su propio promedio',
    riesgo: { etiqueta: 'Bajó su ritmo', tasa: 31.6, n: 526 }, referencia: { etiqueta: 'Mantiene su ritmo', tasa: 17.9, n: 2409 },
    lectura: 'No importa cuánto maneja, sino si bajó frente a su costumbre: el riesgo tiene forma de U, menor entre 85 % y 115 % de su promedio.',
    compa: 'Activa abonos más pequeños o reprogramar antes del vencimiento.',
  },
  {
    id: 'madrugada', dominio: 'GPS', titulo: 'Turno de madrugada (22:00 a 5:59)',
    riesgo: { etiqueta: 'Más de 30 % de madrugada', tasa: 24.4, n: 790 }, referencia: { etiqueta: '15 % o menos', tasa: 12.2, n: 892 },
    lectura: 'Extender la jornada a la madrugada suele ser rescatar ingresos de urgencia. Los turnos de mañana y tarde protegen.',
    compa: 'Ajusta la hora de contacto al turno: nunca llamar a quien recién terminó de madrugada.',
  },
  {
    id: 'feriados', dominio: 'GPS', titulo: 'Feriados y víspera de cuota',
    riesgo: { etiqueta: 'Menos del 80 % de su ritmo', tasa: 30.7, n: 254 }, referencia: { etiqueta: 'Más del 120 %', tasa: 21.2, n: 340 },
    lectura: 'Quien no aprovecha los días de alta demanda llega con menos caja a la cuota.',
    compa: 'Avisa los días de alta demanda antes del vencimiento.',
  },
  {
    id: 'bateria', dominio: 'Vehículo', titulo: 'Batería principal bajo 10.5 V',
    riesgo: { etiqueta: 'Caídas de voltaje', tasa: 27.4 }, referencia: { etiqueta: 'Batería sana (más de 12 V)', tasa: 18.2 },
    lectura: 'Las fallas eléctricas anticipan taller o desconexiones antes del impago. Un voltaje en 0 no es batería mala: es un equipo sin lectura.',
    compa: 'Ofrece taller preventivo en convenio antes de que la unidad se detenga.',
  },
  {
    id: 'fraccionado', dominio: 'Pagos', titulo: 'Cuota bajo acuerdo de pago fraccionado',
    riesgo: { etiqueta: 'Con acuerdo fraccionado', tasa: 85.34 }, referencia: { etiqueta: 'Tasa base de la flota', tasa: 20.53 },
    lectura: 'Un fraccionamiento no resuelve el problema por sí solo: casi 9 de cada 10 terminan en atraso grave.',
    compa: 'Seguimiento cercano de cada abono del acuerdo, no un recordatorio genérico.',
  },
]

// Tasa de atraso por macro-zona de operación (agregada; chi² = 14.05, p = 0.0153).
export const ZONAS = [
  { zona: 'Callao y Oeste', tasa: 25.1 },
  { zona: 'Lima Norte', tasa: 23.6 },
  { zona: 'Lima Centro', tasa: 19.8 },
  { zona: 'Lima Sur', tasa: 18.5 },
  { zona: 'Lima Este', tasa: 17.1 },
]
export const CAMBIO_ZONA = 'Además, cambiar bruscamente de zonas habituales en la última semana se asocia con más atraso (rho = +0.076): el conductor busca clientela fuera de sus rutas y gasta más combustible con menos retorno.'

// Alertas tempranas para quien venía al día (tasa de primer atraso).
export const AL_DIA = [
  { titulo: 'Caída de kilometraje en la víspera de la cuota', riesgo: 12.5, referencia: 8.3 },
  { titulo: 'Batería baja reiterada (3 o más días)', riesgo: 13.0, referencia: 8.4 },
]

// Tasa real de atraso por la gestión que recomendó Compa (semanas 42 y 43).
export const POR_GESTION = [
  { gestion: 'Verificar taller o siniestro', contratos: 84, atraso: 80 },
  { gestion: 'Cobranza firme', contratos: 74, atraso: 78 },
  { gestion: 'Seguimiento de acuerdo', contratos: 46, atraso: 72 },
  { gestion: 'Revisión técnica', contratos: 22, atraso: 59 },
  { gestion: 'Recordatorio amable', contratos: 4, atraso: 25 },
  { gestion: 'Apoyo preventivo', contratos: 25, atraso: 24 },
]

export const DESCARTADAS = [
  'Frenadas y aceleraciones de día: reflejan el tráfico de Lima, no la mora.',
  'Días de la semana sueltos: solo domingos y feriados mostraron diferencia.',
  'Cortes aislados de señal GPS: responden a cobertura, no a inactividad.',
  'Firma de evasión de señal y variabilidad del kilometraje: sin relación con el atraso; desactivadas en las reglas.',
]
