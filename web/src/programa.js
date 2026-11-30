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
  { cuotas: 13, tipo: 'tasa', puntos: 1, titulo: 'Subir a Top: tu tasa baja 1 punto' },
  { cuotas: 26, tipo: 'tasa', puntos: 2, titulo: 'Subir a Vip: tu tasa baja 2 puntos más' },
  { cuotas: 39, tipo: 'premio', titulo: 'Un ciclo en Vip: mantenimiento gratis' },
]

// Niveles y beneficios reales de Lizzo+ según su página (lista completa de cada nivel), y lo que
// suma Compa en cada uno (acumulado).
export const LIZZO = [
  {
    numero: 1, nombre: 'Go',
    beneficios: ['Orientación médica 24 h y telemedicina', 'Asistencia 365 por S/ 5 al mes', '10 % en lavado'],
    compa: ['Comodines por puntualidad', 'Metas de ahorro y Puntaje Compa'],
  },
  {
    numero: 2, nombre: 'Top',
    beneficios: ['Orientación médica 24 h y telemedicina', 'Asistencia 365 gratis', 'Descuento de GNV en Enpex', 'Regalo de cumpleaños y kit del conductor', '25 % en lavado, una vez al mes'],
    compa: ['Tu tasa baja 1 punto'],
  },
  {
    numero: 3, nombre: 'Vip',
    beneficios: ['Orientación médica 24 h y telemedicina', 'Asistencia 365 gratis', 'Descuento de GNV en Enpex', 'Regalo de cumpleaños y kit del conductor', 'Financiamiento de multas', 'Acceso a financiamiento de flota', '50 % en lavado, una vez al año'],
    compa: ['Tu tasa baja 2 puntos más', 'Mantenimiento gratis por cada ciclo en Vip'],
  },
]

// Regla de Lizzo+: un mes es puntual si pagó a tiempo la mayoría de sus cuotas. En el ciclo de
// 3 meses: 3 puntuales sube (o mantiene Vip), 2 mantiene, 0 o 1 baja.
function resultadoCiclo(nivel, meses) {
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
  const cuota = Math.max(1, Number(alerta.num_cuota) || 1)
  const pagadas = Math.min(s.plazo, cuota - 1)
  const alDia = String(alerta.carril_cliente).toLowerCase().startsWith('al d')
  const racha = alDia ? pagadas : Math.min(pagadas, Math.floor(hash(claveAlerta(alerta)) * 4))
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

  // Nivel Lizzo+ al inicio del ciclo (en la demo se estima; en producción viene de Lizzo+).
  let numeroNivel = racha >= 26 ? 3 : racha >= 13 ? 2 : 1
  if (!alDia && pagadas >= 13) numeroNivel = hash(`${claveAlerta(alerta)}-nivel`) > 0.5 ? 2 : 1
  const nivel = LIZZO[numeroNivel - 1]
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
    siPaga: { ...siPaga, nombre: LIZZO[siPaga.nivel - 1].nombre },
    siNoPaga: { ...siNoPaga, nombre: LIZZO[siNoPaga.nivel - 1].nombre },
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
    texto: 'El conductor ve qué parte del vehículo ya es suyo y cuándo será dueño.',
    fuente: 'Tugende (Uganda): "maneja para ser dueño", 5,000 conductores ya pagaron su moto. M-KOPA usa el mismo modelo.',
    url: 'https://impactalpha.com/?p=83153',
  },
  {
    idea: 'Lizzo+ con premio financiero',
    texto: 'Subir a Top o Vip también baja la tasa y da mantenimiento gratis. Premios seguros, nada de sorteos.',
    fuente: 'Bajar la tasa tras 3 pagos puntuales redujo los atrasos en créditos de auto (Collins y otros, 2018). Los sorteos no cambiaron la conducta (Burke, 2021).',
    url: 'https://ideas.repec.org/a/bla/jconsa/v52y2018i1p197-208.html',
  },
  {
    idea: 'Mensaje firmado por su asesora',
    texto: 'El recordatorio llega con el nombre de quien lleva su caso, no de un bot.',
    fuente: 'En Filipinas, los SMS solo mejoraron el pago cuando llevaban el nombre del asesor (Karlan, Morten y Zinman).',
    url: 'https://behavioralpolicy.org/wp-content/uploads/2017/05/BSP_vol1is2_-Karlan.pdf',
  },
  {
    idea: 'Alcancía diaria',
    texto: 'Abonos pequeños por Yape o Plin cada día que llenan la cuota de la semana.',
    fuente: 'M-KOPA y Watu cobran al ritmo en que gana el cliente; en India, cuotas más flexibles no subieron la mora (Field y Pande).',
    url: 'https://m-kopa.com/impact',
  },
  {
    idea: 'Comodín además del congelamiento',
    texto: 'Lizzo+ ya congela el nivel por accidente. El comodín, ganado cada 13 cuotas puntuales, cubre otros imprevistos: esa semana paga la mitad y el resto va a las 4 siguientes.',
    fuente: 'Casos de Watu en Uganda muestran que una emergencia familiar puede terminar en el retiro de la moto si no hay salida previa.',
    url: 'https://globalpressjournal.com/?p=10062798',
  },
  {
    idea: 'Puntaje Compa',
    texto: 'Pagar a tiempo, ahorrar y cumplir metas sube un puntaje explicable que da tasa preferencial en el próximo financiamiento.',
    fuente: 'Watu y M-KOPA usan el historial de pagos para dar acceso a más productos.',
    url: 'https://the-star.co.ke/business/2026-05-28-asset-linked-loans-gain-ground-as-kenyans-escape-consumption-borrowing',
  },
]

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
