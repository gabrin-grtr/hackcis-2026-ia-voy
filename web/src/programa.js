// Lizzo+ con Compa: el programa de puntualidad que Millennium ya tiene (niveles Go, Top y Vip,
// https://lizzo.io/beneficios-lizzo/) más lo que Compa le agrega para que evite atrasos.
// Los montos son supuestos editables: los datos del reto no traen precio, tasa ni plazo.

import { claveAlerta } from './componentes/comunes.jsx'

export const SUPUESTOS = {
  precio: 9000, // soles financiados
  tea: 0.45, // tasa efectiva anual
  plazo: 104, // cuotas semanales
  costoAtraso: 90, // soles que cuesta gestionar un atraso de 7 o más días (llamadas, visita, capital inmovilizado)
  premioMantenimiento: 120, // soles
}

// Comodín: se gana con puntualidad, no se compra. La semana que se usa, el conductor paga
// la mitad y el resto se reparte en las cuotas siguientes (no se manda al final del plazo).
export const COMODIN = { cadaCuotas: 13, maximo: 2, repartirEn: 4 }

export const PERFILES_FINANCIAMIENTO = [
  { id: 'moto', nombre: 'Moto', precio: 9000, tea: 0.45, plazo: 104 },
  { id: 'auto', nombre: 'Auto Lizzo', precio: 45000, tea: 0.3, plazo: 156 },
]

// Lo que Compa agrega a Lizzo+: la tasa baja al subir de nivel (un ciclo de 3 meses son unas
// 13 cuotas semanales). Al conductor se le muestra en soles y en premios concretos.
export const HITOS = [
  { cuotas: 13, tipo: 'tasa', puntos: 1, titulo: 'Subir a Top, tu tasa baja 1 punto' },
  { cuotas: 26, tipo: 'tasa', puntos: 2, titulo: 'Subir a Vip, tu tasa baja 2 puntos más' },
  { cuotas: 39, tipo: 'premio', titulo: 'Un ciclo en Vip, mantenimiento gratis' },
]

// Niveles y beneficios base de Lizzo+ según lizzo.io/beneficios-lizzo/, y cómo Compa los
// complementa en la operación sin modificar reglas financieras internas no publicadas.
export const LIZZO = [
  {
    numero: 1, nombre: 'Go',
    beneficios: ['Orientación médica 24 h y telemedicina', 'Asistencia 365 por S/ 5 al mes', '10 % en lavado'],
    compa: ['Aviso previo cuando la cuota decide el ascenso a Top', 'Meta diaria en WhatsApp si baja el recorrido en la semana'],
  },
  {
    numero: 2, nombre: 'Top',
    beneficios: ['Orientación médica 24 h y telemedicina', 'Asistencia 365 gratis', 'Descuento de GNV en Enpex', 'Regalo de cumpleaños y kit del conductor', '25 % en lavado, una vez al mes'],
    compa: ['Recordatorio al día 4 para proteger el nivel Top', 'Sugerencia oportuna de asistencia médica o descuento de GNV ante caída operativa'],
  },
  {
    numero: 3, nombre: 'Vip',
    beneficios: ['Orientación médica 24 h y telemedicina', 'Asistencia 365 gratis', 'Descuento de GNV en Enpex', 'Regalo de cumpleaños y kit del conductor', 'Financiamiento de multas', 'Acceso a financiamiento de flota', '50 % en lavado, una vez al año', 'Sorteos exclusivos'],
    compa: ['Alerta temprana para no perder el nivel Vip', 'Fraccionamiento temprano antes del día 7 ante falta de liquidez o parada técnica'],
  },
]

export const SIN_NIVEL = { numero: 0, nombre: 'Sin nivel', beneficios: [], compa: [] }

export const ESTILOS_NIVEL_LIZZO = {
  0: {
    caja: 'border border-dashed border-tinta/20 bg-white text-tinta',
    brillo: false,
    titulo: 'text-niebla',
    pildora: 'bg-fondo text-niebla',
    detalle: 'text-niebla',
  },
  1: {
    caja: 'border border-[#A96A32]/35 bg-[linear-gradient(135deg,#6E3E16_0%,#A96A32_30%,#DFA76E_50%,#9E5E28_72%,#5C3210_100%)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.45),inset_0_-1px_0_rgba(0,0,0,0.2)]',
    brillo: true,
    titulo: 'text-white',
    pildora: 'border border-white/25 bg-white/20 text-white backdrop-blur-sm',
    detalle: 'text-white/90',
  },
  2: {
    caja: 'border border-[#D99B06]/45 bg-[linear-gradient(135deg,#BA7E00_0%,#F6B51E_30%,#FEF08A_50%,#E5A108_72%,#9E6800_100%)] text-[#070F3F] shadow-[inset_0_1px_0_rgba(255,255,255,0.65),inset_0_-1px_0_rgba(0,0,0,0.12)]',
    brillo: true,
    titulo: 'text-[#070F3F]',
    pildora: 'border border-[#070F3F]/15 bg-[#070F3F]/12 text-[#070F3F]',
    detalle: 'text-[#070F3F]/85',
  },
  3: {
    caja: 'border border-[#0284C7]/40 bg-[linear-gradient(135deg,#054B75_0%,#0284C7_30%,#7DD3FC_50%,#0369A1_72%,#064368_100%)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.55),inset_0_-1px_0_rgba(0,0,0,0.18)]',
    brillo: true,
    titulo: 'text-white',
    pildora: 'border border-white/25 bg-white/20 text-white backdrop-blur-sm',
    detalle: 'text-white/90',
  },
}

const nombreDeNivel = (n) => (n <= 0 ? SIN_NIVEL.nombre : LIZZO[n - 1].nombre)

// Regla de Lizzo+: un mes es puntual si pagó a tiempo la mayoría de sus cuotas. En el ciclo de
// 3 meses: 3 puntuales sube (o mantiene Vip), 2 mantiene, 0 o 1 baja.
function resultadoCiclo(nivel, meses) {
  if (nivel <= 0) return meses >= 3 ? { tipo: 'sube', nivel: 1 } : { tipo: 'mantiene', nivel: 0 }
  if (meses >= 3) return nivel < 3 ? { tipo: 'sube', nivel: nivel + 1 } : { tipo: 'mantiene', nivel }
  if (meses === 2) return { tipo: 'mantiene', nivel }
  return nivel > 1 ? { tipo: 'baja', nivel: nivel - 1 } : { tipo: 'mantiene', nivel }
}

const tasaSemanal = (tea) => (1 + tea) ** (1 / 52) - 1

// Cronograma francés semanal; al cambiar la tasa se recalcula la cuota sobre el saldo.
export function cronograma(precio, tea, plazo, cambios = {}) {
  let saldo = precio
  let t = tea
  let interes = 0
  const cuotas = []
  for (let s = 1; s <= plazo; s += 1) {
    if (cambios[s] !== undefined) t = cambios[s]
    const i = tasaSemanal(t)
    const restantes = plazo - s + 1
    const cuota = i === 0 ? saldo / restantes : (saldo * i) / (1 - (1 + i) ** -restantes)
    const pagoInteres = saldo * i
    interes += pagoInteres
    saldo -= cuota - pagoInteres
    cuotas.push(cuota)
  }
  return { interes, cuotas }
}

function cambiosPorHitos(tea, hitos) {
  const cambios = {}
  let t = tea
  hitos.filter((h) => h.tipo === 'tasa').forEach((h) => {
    t -= h.puntos / 100
    cambios[h.cuotas + 1] = t
  })
  return cambios
}

export function economia(s = SUPUESTOS, hitos = HITOS) {
  const base = cronograma(s.precio, s.tea, s.plazo)
  const premio = cronograma(s.precio, s.tea, s.plazo, cambiosPorHitos(s.tea, hitos))
  const ahorroTasa = base.interes - premio.interes
  const premios = hitos.filter((h) => h.tipo === 'premio' && h.cuotas <= s.plazo).length * s.premioMantenimiento
  const costo = ahorroTasa + premios
  const cuota = base.cuotas[0]
  return {
    cuota,
    interesBase: base.interes,
    ahorroTasa,
    premios,
    costo,
    ahorroSemanalTasa: ahorroTasa / Math.max(1, s.plazo - (hitos.find((h) => h.tipo === 'tasa')?.cuotas ?? 0)),
    cuotasEquivalentes: costo / cuota,
    atrasosParaCubrir: costo / Math.max(1, s.costoAtraso),
  }
}

function hash(texto) {
  let h = 2166136261
  for (const c of texto) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return (h >>> 0) / 4294967295
}

// Estado del conductor en el programa. En la demo la racha se estima con el carril del
// contrato; en producción sale del historial de pagos del Bloque 1.
export function estadoConductor(alerta, s = SUPUESTOS) {
  const cuota = Math.max(1, Number(alerta.num_cuota ?? alerta.n_cuota) || 1)
  const pagadas = Math.min(s.plazo, cuota - 1)
  const alDia = String(alerta.carril_cliente || 'Al día').toLowerCase().startsWith('al d')
  const prob = Number(alerta.probabilidad_atraso ?? alerta.probabilidad ?? 0)
  const diasEsperados = Number(alerta.dias_atraso_esperados ?? 0)
  const riesgo = String(alerta.nivel_riesgo || '').toLowerCase()
  const voluntad = String(alerta.voluntad_pago || '').toLowerCase()
  const estadoGestion = String(alerta.estado_gestion || '').toUpperCase()
  const accion = String(alerta.accion_recomendada || '').toLowerCase()
  const semilla = hash(claveAlerta(alerta))

  const conMoraORiesgoAlto =
    !alDia ||
    riesgo === 'alto' ||
    riesgo === 'crítico' ||
    riesgo === 'critico' ||
    prob >= 0.45 ||
    voluntad === 'baja' ||
    diasEsperados >= 3 ||
    estadoGestion === 'COBRANZA_ACTIVA_PRIORITARIA' ||
    accion.startsWith('alerta prioritaria')

  const riesgoModerado =
    prob >= 0.25 ||
    riesgo === 'medio' ||
    diasEsperados >= 1 ||
    estadoGestion === 'ALERTA_TECNICA_O_EVASION'

  // Simulación coherente de Lizzo+: clientes con mora o riesgo alto quedan fuera de nivel;
  // solo clientes al día con bajo riesgo y buena voluntad alcanzan Top o Vip.
  let racha = 0
  let numeroNivel = 0
  if (conMoraORiesgoAlto) {
    racha = 0
    numeroNivel = 0
  } else if (riesgoModerado) {
    racha = Math.min(pagadas, 3 + Math.floor(semilla * 11))
    numeroNivel = pagadas >= 13 && prob < 0.35 && diasEsperados < 2 ? 2 : 1
  } else {
    racha = pagadas
    numeroNivel = racha >= 26 ? 3 : racha >= 13 ? 2 : 1
  }

  const fecha = new Date(`${alerta.fecha_esperada}T12:00:00`)
  const fechaDueno = Number.isNaN(fecha.getTime()) ? null : new Date(fecha.getTime() + (s.plazo - cuota) * 7 * 86400000)
  const siguiente = HITOS.find((h) => h.cuotas > racha) ?? null
  // Historial de cuotas: true a tiempo, false atrasada, null sin datos (contrato más nuevo).
  const aTiempo = (atras) => {
    if (atras > pagadas) return null
    if (atras <= racha) return true
    if (atras === racha + 1) return false // la cuota que cortó la racha
    return hash(`${claveAlerta(alerta)}-${atras}`) > 0.35
  }
  const ultimas = Array.from({ length: 8 }, (_, i) => aTiempo(8 - i))
  const nivel = numeroNivel === 0 ? SIN_NIVEL : LIZZO[numeroNivel - 1]
  const mesPuntual = (desde) => {
    const marcas = [desde, desde + 1, desde + 2, desde + 3].map(aTiempo).filter((x) => x !== null)
    return marcas.length < 4 ? null : marcas.filter(Boolean).length >= 3
  }
  const cerrados = [mesPuntual(9), mesPuntual(5)] // hace 2 meses y el mes pasado
  const enCurso = [3, 2, 1].map(aTiempo).filter(Boolean).length // cuotas del mes ya pagadas a tiempo
  const base = cerrados.filter(Boolean).length
  const siPaga = resultadoCiclo(numeroNivel, base + (enCurso + 1 >= 3 ? 1 : 0))
  const siNoPaga = resultadoCiclo(numeroNivel, base + (enCurso >= 3 ? 1 : 0))
  const ciclo = {
    meses: [...cerrados, enCurso + 1 >= 3 ? 'pendiente' : false],
    siPaga: { ...siPaga, nombre: nombreDeNivel(siPaga.nivel) },
    siNoPaga: { ...siNoPaga, nombre: nombreDeNivel(siNoPaga.nivel) },
    enJuego: siPaga.nivel !== siNoPaga.nivel || siPaga.tipo !== siNoPaga.tipo,
  }
  const { cuotas } = cronograma(s.precio, s.tea, s.plazo)
  const cuotaSemanal = cuotas[Math.min(cuotas.length - 1, cuota - 1)]
  return {
    cuota,
    pagadas,
    avance: pagadas / s.plazo,
    restantes: s.plazo - pagadas,
    fechaDueno,
    racha,
    siguiente,
    faltan: siguiente ? siguiente.cuotas - racha : 0,
    nivel,
    ciclo,
    ultimas,
    cuotaSemanal,
    abonoDiario: Math.ceil(cuotaSemanal / 6),
    comodines: Math.min(COMODIN.maximo, Math.floor(racha / COMODIN.cadaCuotas)),
    proximoComodin: COMODIN.cadaCuotas - (racha % COMODIN.cadaCuotas),
    mitad: Math.ceil(cuotaSemanal / 2),
    recargo: Math.ceil(cuotaSemanal / 2 / COMODIN.repartirEn),
    hitosLogrados: HITOS.filter((h) => racha >= h.cuotas),
  }
}

// Lo que lleva abonado esta semana. En la demo se estima; en producción sale de los pagos parciales.
export function abonadoSemana(alerta, e = estadoConductor(alerta)) {
  const dias = Math.floor(hash(`${claveAlerta(alerta)}-alcancia`) * 5)
  return Math.min(e.cuotaSemanal, dias * e.abonoDiario)
}

// Frases concretas con los datos del conductor, nunca citas genéricas ni ubicaciones.
export function frasesDelDia(alerta) {
  const e = estadoConductor(alerta)
  const abonado = abonadoSemana(alerta, e)
  const frases = []
  if (e.ciclo.enJuego) frases.push(`Si pagas a tiempo esta semana, ${e.ciclo.siPaga.tipo === 'sube' ? `subes a ${e.ciclo.siPaga.nombre}` : `te mantienes en ${e.ciclo.siPaga.nombre}`} en Lizzo+.`)
  if (e.siguiente && e.faltan <= 6) frases.push(`Te ${e.faltan === 1 ? 'falta 1 cuota' : `faltan ${e.faltan} cuotas`} a tiempo para: ${e.siguiente.titulo.charAt(0).toLowerCase() + e.siguiente.titulo.slice(1)}. Esta semana cuenta.`)
  if (abonado < e.cuotaSemanal) frases.push(`Llevas ${soles(abonado)} de ${soles(e.cuotaSemanal)} esta semana. Con ${soles(e.abonoDiario)} hoy llegas a ${soles(Math.min(e.cuotaSemanal, abonado + e.abonoDiario))}.`)
  if (e.racha >= 2) frases.push(`Llevas ${e.racha} cuotas puntuales seguidas. Mantén la racha esta semana.`)
  if (alerta.mejor_dia_pago) frases.push(`Tu mejor día suele ser el ${alerta.mejor_dia_pago}. Si ese día apartas ${soles(e.abonoDiario * 2)}, la semana se cubre más rápido.`)
  if (e.comodines < COMODIN.maximo && e.proximoComodin <= 4) frases.push(`En ${e.proximoComodin} cuotas puntuales ganas un comodín para cualquier imprevisto.`)
  if (e.avance >= 0.5) frases.push(`Ya pagaste ${e.pagadas} cuotas: pasaste la mitad del camino para que el vehículo sea tuyo.`)
  if (!frases.length) frases.push(`Tu cuota de ${soles(e.cuotaSemanal)} se completa con ${soles(e.abonoDiario)} al día.`)
  return frases
}

export const soles = (n) => `S/ ${Math.round(n).toLocaleString('es-PE')}`

// Evidencia que respalda cada idea, para el panel y el pitch.
export const EVIDENCIA = [
  {
    idea: 'Camino a ser dueño',
    texto: 'El conductor ve qué parte del vehículo ya es suya y cuándo completará el pago total.',
    fuente: 'Tugende en Uganda aplicó el modelo maneja para ser dueño con 5,000 conductores que completaron su moto. M-KOPA usa el mismo enfoque.',
    url: 'https://impactalpha.com/?p=83153',
  },
  {
    idea: 'Lizzo+ con premio financiero',
    texto: 'Subir a Top o Vip también reduce la tasa y entrega mantenimiento gratis con premios seguros.',
    fuente: 'Bajar la tasa tras 3 pagos puntuales redujo los atrasos en créditos de auto según Collins y otros en 2018. Los sorteos no cambiaron la conducta según Burke en 2021.',
    url: 'https://ideas.repec.org/a/bla/jconsa/v52y2018i1p197-208.html',
  },
  {
    idea: 'Mensaje firmado por su asesora',
    texto: 'El recordatorio llega con el nombre de quien acompaña su caso y no desde un robot.',
    fuente: 'En Filipinas, los mensajes SMS solo mejoraron el pago cuando llevaban el nombre del asesor según Karlan, Morten y Zinman.',
    url: 'https://behavioralpolicy.org/wp-content/uploads/2017/05/BSP_vol1is2_-Karlan.pdf',
  },
  {
    idea: 'Alcancía diaria',
    texto: 'Abonos pequeños por Yape o Plin cada día que completan la cuota de la semana.',
    fuente: 'M-KOPA y Watu cobran al ritmo en que gana el cliente. En India, cuotas más flexibles no subieron la mora según Field y Pande.',
    url: 'https://m-kopa.com/impact',
  },
  {
    idea: 'Comodín además del congelamiento',
    texto: 'Lizzo+ ya congela el nivel por accidente. El comodín se gana cada 13 cuotas puntuales y cubre imprevistos pagando la mitad esa semana y el resto en 4 cuotas.',
    fuente: 'Casos de Watu en Uganda muestran que una emergencia familiar puede terminar en el retiro de la moto si no existe una salida previa.',
    url: 'https://globalpressjournal.com/?p=10062798',
  },
  {
    idea: 'Puntaje Compa',
    texto: 'Pagar a tiempo, ahorrar y cumplir metas sube un puntaje claro que da tasa preferencial en el próximo financiamiento.',
    fuente: 'Watu y M-KOPA usan el historial de pagos para dar acceso a más productos financieros.',
    url: 'https://the-star.co.ke/business/2026-05-28-asset-linked-loans-gain-ground-as-kenyans-escape-consumption-borrowing',
  },
]

export const PAGINA_LIZZO = {
  hero: {
    insignia: 'Millennium · Lizzo',
    ventana: '2–15 nov',
    tituloInicio: 'Lizzo+ con Compa para evitar ',
    tituloResalte: 'atrasos antes del día 7',
    bajada:
      'Millennium ya premia la puntualidad con los niveles Go, Top y Vip. Compa conecta esos beneficios con las 702 cuotas de la quincena para acompañar a tiempo y proteger cada nivel.',
    notaPie: 'Seguimiento en vivo sobre 351 clientes al día del 2 al 15 de noviembre',
    kpis: [
      { id: 'clientes', etiqueta: 'Clientes al día', subtitulo: 'Sin atrasos al inicio de la quincena' },
      { id: 'recordatorio', etiqueta: 'Cuotas con aviso al día 4', subtitulo: 'Reciben recordatorio antes de atrasarse' },
      { id: 'enJuego', etiqueta: 'Con nivel en juego', subtitulo: 'Si pagan a tiempo suben o lo mantienen; si fallan, bajan' },
    ],
    navegacion: [
      ['lizzo-niveles', 'Niveles y beneficios'],
      ['lizzo-juego', 'Quién se juega el nivel'],
      ['lizzo-calculadora', 'Calculadora de viabilidad'],
      ['lizzo-ideas', 'Ideas con respaldo'],
    ],
  },
  niveles: {
    etiqueta: 'Programa actual y evolución',
    titulo: 'Niveles y beneficios de Lizzo+ con Compa',
    bajada:
      'Cada nivel conserva los beneficios oficiales de Lizzo y suma acompañamiento preventivo de Compa para que el conductor los aproveche y proteja su nivel antes del vencimiento.',
    etiquetaBeneficios: 'Beneficios Lizzo+',
    etiquetaCompa: 'Complemento Compa',
    etiquetaNivel: 'Nivel',
    etiquetaHoy: 'Lizzo+ hoy',
    etiquetaConCompa: 'Con Compa',
    tituloComparativa: 'Cómo complementa Compa a Lizzo+ en el día a día',
    fuenteTexto: 'Beneficios base tomados de',
    fuenteEnlace: 'lizzo.io/beneficios-lizzo',
    fuenteUrl: 'https://lizzo.io/beneficios-lizzo/',
    comparativa: [
      [
        'El nivel se calcula al cerrar el ciclo, cuando el atraso ya ocurrió.',
        'Avisa antes qué cuota decide el nivel para proteger Top o subir desde Go.',
      ],
      [
        'Ofrece asistencia médica, auxilio vial, lavado y descuento en GNV.',
        'Conecta esos beneficios con alertas GPS para aliviar gastos en semanas de baja actividad.',
      ],
      [
        'El nivel se congela solo en casos de accidente registrado.',
        'Deriva fallas eléctricas o paradas técnicas a soporte antes de presionar con cobranza.',
      ],
      [
        'El conductor activa sus beneficios de forma manual por WhatsApp.',
        'Muestra su nivel, su cuota en juego y recordatorios claros al día 4.',
      ],
      [
        'Premia únicamente el historial que ya cerró en meses anteriores.',
        'Propone metas diarias alcanzables y fraccionamiento temprano antes del día 7 para cuidar el historial.',
      ],
    ],
  },
  juego: {
    etiqueta: 'Cartera viva del 2 al 15 de noviembre',
    titulo: 'Quién se juega el nivel en esta quincena',
    bajada:
      'Clientes al día cuyas cuotas entre el 2 y el 15 de noviembre requieren recordatorio al día 4 o acompañamiento prioritario para no perder su nivel.',
    buscarPlaceholder: 'Buscar por código CLI o cuota',
    etiquetaCuota: 'Cuota',
    etiquetaVencimiento: 'Vencimiento',
    etiquetaRiesgo: 'Probabilidad de atraso',
    etiquetaRacha: 'Racha estimada',
    etiquetaRecordatorio: 'Recordatorio día 4',
    etiquetaPrioritaria: 'Alerta prioritaria',
    etiquetaSube: 'Sube si paga',
    etiquetaBaja: 'Baja si se atrasa',
    etiquetaMantiene: 'Mantiene nivel',
    botonCaso: 'Abrir en Casos',
    botonCelular: 'Ver en Celular',
    sinResultados: 'Ningún cliente coincide con el filtro y búsqueda actual.',
    filtros: [
      { id: 'todos', etiqueta: 'Todos en juego' },
      { id: 'recordatorio', etiqueta: 'Recordatorio día 4' },
      { id: 'prioritaria', etiqueta: 'Alerta prioritaria' },
      { id: 'suben', etiqueta: 'Suben si pagan' },
      { id: 'bajan', etiqueta: 'Bajan si se atrasan' },
    ],
  },
  calculadora: {
    etiqueta: 'Simulador de retorno',
    titulo: 'Cuánto ahorra evitar atrasos frente al incentivo mensual',
    bajada:
      'Simula el impacto mensual con valores operativos simples: tamaño de flota al día, costo operativo de cada mora y atrasos evitados con acompañamiento preventivo.',
    etiquetaUnidades: 'Unidades al día en seguimiento',
    etiquetaCostoAtraso: 'Costo operativo por cada atraso de 7+ días',
    etiquetaAtrasosEvitados: 'Atrasos evitados al mes',
    etiquetaIncentivoUnidad: 'Incentivo mensual por unidad',
    etiquetaInversion: 'Inversión mensual en incentivos',
    etiquetaAhorroMensual: 'Ahorro mensual por mora evitada',
    etiquetaRetornoNeto: 'Retorno neto mensual',
    etiquetaEquilibrio: 'Punto de equilibrio mensual',
    etiquetaComparativa: 'Comparativa mensual y trimestral',
    barraCosto: 'Inversión mensual del programa',
    barraAhorro: 'Mora evitada en el mes',
    barraTrimestre: 'Ahorro neto proyectado en 3 meses',
    notaPiloto:
      'Configuración sugerida para validar en piloto de 4 semanas frente al grupo de gestión tradicional.',
  },
  ideas: {
    etiqueta: 'Evidencia en campo y literatura',
    titulo: 'Ideas con respaldo en datos de Millennium',
    bajada:
      'Cada incentivo del programa responde a un hallazgo medido en la operación real de la flota y a estudios en financiamiento de vehículos.',
    hallazgosTitulo: 'Hallazgos validados en la operación',
    hallazgos: [
      {
        metrica: '45%',
        titulo: 'Metas diarias antes del día 4',
        detalle:
          'El seguimiento en víspera logra que 45% de los conductores compense la caída operativa antes del cuarto día sin llegar a llamada.',
        etiqueta: 'Auto-regularización en víspera',
        tono: 'verde',
      },
      {
        metrica: '1.4×',
        titulo: 'Bonos de combustible o temporada en feriados',
        detalle:
          'Cuando baja la actividad en días feriados el riesgo sube 1.4 veces; los bonos dirigidos sostienen el turno y evitan el atraso.',
        etiqueta: 'Riesgo por baja actividad',
        tono: 'acento',
      },
      {
        metrica: '55% → 3%',
        titulo: 'Comodín preventivo antes del día 7',
        detalle:
          'Activar un fraccionamiento temprano o comodín antes del séptimo día reduce la reincidencia de atraso de 55% a apenas 3%.',
        etiqueta: 'Fraccionamiento temprano',
        tono: 'marca',
      },
    ],
    respaldoTitulo: 'Respaldo internacional en microfinanzas vehiculares',
    enlaceTexto: 'Ver fuente',
  },
}

export function resumirClientesLizzo(cuotas = [], s = SUPUESTOS) {
  const porCliente = new Map()
  for (const reg of cuotas) {
    if (!reg?.codigo_cliente) continue
    const lista = porCliente.get(reg.codigo_cliente) ?? []
    lista.push(reg)
    porCliente.set(reg.codigo_cliente, lista)
  }

  const clientes = []
  let cuotasRecordatorio = 0

  for (const [codigo_cliente, regs] of porCliente.entries()) {
    const ordenadas = [...regs].sort((a, b) => Number(b.probabilidad || 0) - Number(a.probabilidad || 0))
    const principal = ordenadas[0]
    const tieneRecordatorio = regs.some((r) => String(r.accion_recomendada || '').startsWith('Preventiva: recordatorio día 4'))
    const tienePrioritaria = regs.some((r) => String(r.accion_recomendada || '').startsWith('Alerta prioritaria'))
    cuotasRecordatorio += regs.filter((r) => String(r.accion_recomendada || '').startsWith('Preventiva: recordatorio día 4')).length

    const prob = Number(principal.probabilidad || 0)
    const diasExp = Number(principal.dias_atraso_esperados || 0)
    const estado = estadoConductor(
      {
        ...principal,
        num_cuota: principal.n_cuota,
        probabilidad_atraso: prob,
        carril_cliente: tienePrioritaria || diasExp >= 3 ? 'Con mora previa' : 'Al día',
        codigo_unidad: codigo_cliente,
      },
      s,
    )

    const enJuego = tieneRecordatorio || tienePrioritaria || prob >= 0.35
    let decision = 'mantiene'
    if (enJuego) {
      if (estado.nivel.numero > 1 && (tienePrioritaria || prob >= 0.45)) {
        decision = 'baja'
      } else if (estado.nivel.numero < 3) {
        decision = 'sube'
      } else {
        decision = 'baja'
      }
    }

    clientes.push({
      codigo_cliente,
      n_cuota: principal.n_cuota,
      cuotas_ventana: regs.length,
      fecha_esperada: principal.fecha_esperada,
      probabilidad: prob,
      dias_atraso_esperados: Number(principal.dias_atraso_esperados || 0),
      prob_quiebre_4d: Number(principal.prob_quiebre_4d || 0),
      accion_recomendada: principal.accion_recomendada,
      tieneRecordatorio,
      tienePrioritaria,
      enJuego,
      decision,
      nivelActual: estado.nivel.nombre,
      racha: estado.racha,
      faltanHito: estado.faltan,
    })
  }

  clientes.sort(
    (a, b) =>
      Number(b.enJuego) - Number(a.enJuego) ||
      Number(b.tieneRecordatorio) - Number(a.tieneRecordatorio) ||
      b.probabilidad - a.probabilidad,
  )

  const enJuegoLista = clientes.filter((c) => c.enJuego)
  return {
    clientes,
    enJuegoLista,
    totalClientes: clientes.length,
    cuotasRecordatorio,
    totalEnJuego: enJuegoLista.length,
    suben: enJuegoLista.filter((c) => c.decision === 'sube').length,
    bajan: enJuegoLista.filter((c) => c.decision === 'baja').length,
  }
}

// Puntaje Compa: historial de responsabilidad con Millennium (0 a 1000). No es una central de
// riesgo ni usa GPS: solo pagos, ahorro y metas cumplidas. Cada parte se explica al conductor.
export const TRAMOS_PUNTAJE = [
  { desde: 0, nombre: 'Construyendo', puntos: 0 },
  { desde: 400, nombre: 'Bueno', puntos: 1 },
  { desde: 700, nombre: 'Muy bueno', puntos: 2 },
  { desde: 850, nombre: 'Excelente', puntos: 3 },
]

export function puntajeCompa(alerta, metas = []) {
  const e = estadoConductor(alerta)
  const conocidas = e.ultimas.filter((x) => x !== null)
  const aTiempo = conocidas.length ? conocidas.filter(Boolean).length / conocidas.length : 0
  const puntualidad = Math.round(aTiempo * 450 + Math.min(150, e.racha * 5))
  const dias = metas.reduce((t, m) => t + (m.dias || 0), 0)
  const ahorro = Math.min(250, dias * 5)
  const cumplidas = metas.filter((m) => m.ahorrado >= m.monto).length
  const logros = Math.min(150, cumplidas * 75)
  const total = puntualidad + ahorro + logros
  const tramo = [...TRAMOS_PUNTAJE].reverse().find((t) => total >= t.desde)
  const siguiente = TRAMOS_PUNTAJE.find((t) => t.desde > total) ?? null
  return {
    total,
    tramo,
    siguiente,
    partes: [
      { nombre: 'Pagar a tiempo', valor: puntualidad, maximo: 600 },
      { nombre: 'Ahorrar seguido', valor: ahorro, maximo: 250 },
      { nombre: 'Metas cumplidas', valor: logros, maximo: 150 },
    ],
  }
}
