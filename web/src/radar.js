export const CABECERA_RADAR = {
  insignia: 'Ventana en vivo',
  ventana: '2 al 15 de noviembre',
  subtituloInsignia: 'Solo clientes al día',
  tituloInicio: 'unidades al día ',
  tituloResalte: 'bajo seguimiento preventivo',
  bajada:
    'Compa evalúa cada cuota del 2 al 15 de noviembre antes de su vencimiento para priorizar llamadas donde sí hacen falta y evitar contactos innecesarios.',
  kpis: [
    { id: 'clientes', etiqueta: 'Clientes al día', sufijoSubtitulo: 'cuotas en la ventana activa' },
    { id: 'prioritaria', etiqueta: 'Fraccionamiento temprano', subtitulo: 'Cupo prioritario antes del día 7' },
    { id: 'sinLlamada', etiqueta: 'Sin gestión telefónica', subtituloAuto: 'auto-regularizan', subtituloPre: 'prepagadas' },
  ],
  saludoCompaInicio: 'Hola, soy Compa. Te sugiero empezar por el cliente ',
  saludoCompaConector: ' en su cuota ',
  saludoCompaCierre: ' porque presenta el mayor riesgo de atraso antes del día 7.',
  botonFicha: 'Ver su ficha',
  botonSenalar: 'Señalar en el radar',
  botonChat: 'Conversar con Compa',
  resumenColaInicio: ' cuotas activas en la ventana actual y ',
  resumenColaMedio: ' en fraccionamiento temprano.',
  botonIrCasos: 'Ir a Casos',
  botonIrPrevencion: 'Ver Prevención',
}

export const SEMANAS_VENTANA = [
  { id: 'todas', etiqueta: 'Todas' },
  { id: 'semana1', etiqueta: '2–8 nov' },
  { id: 'semana2', etiqueta: '9–15 nov' },
]

export const CATEGORIAS_ATENCION = [
  {
    id: 'fraccionamiento',
    accionRaw: 'Alerta prioritaria: fraccionamiento temprano / llamada',
    cuadrante: 'crisis',
    etiqueta: 'Realízales fraccionamiento temprano',
    etiquetaCorta: 'Fraccionamiento',
    detalle: 'Pueden atrasarse antes del día 7 si no acuerdan un pago parcial',
    accionSugerida: 'Proponer pago parcial acotado mediante llamada consultiva antes del vencimiento.',
    color: '#FF6B5E',
    colorTexto: '#D9480F',
    fondoSuave: 'bg-[#FFF1EB]',
    textoClase: 'text-[#D9480F]',
    bordeClase: 'border-[#D9480F]/25',
  },
  {
    id: 'recordatorio',
    accionRaw: 'Preventiva: recordatorio día 4 / seguimiento',
    cuadrante: 'costando',
    etiqueta: 'Recuérdales en el día 4 de atraso',
    etiquetaCorta: 'Recordatorio día 4',
    detalle: 'Bajaron su ritmo y responden bien a una meta diaria',
    accionSugerida: 'Enviar meta diaria alcanzable por WhatsApp y Lizzo al cuarto día.',
    color: '#FFB547',
    colorTexto: '#B54708',
    fondoSuave: 'bg-[#FEF6E7]',
    textoClase: 'text-[#B54708]',
    bordeClase: 'border-[#F6B51E]/40',
  },
  {
    id: 'monitoreo',
    accionRaw: 'Monitoreo pasivo GPS',
    cuadrante: 'prioriza',
    etiqueta: 'Monitorea su GPS',
    etiquetaCorta: 'Monitoreo GPS',
    detalle: 'Siguen trabajando normal y solo requieren seguimiento diario',
    accionSugerida: 'Vigilar actividad y voltaje de la unidad sin asignar llamada.',
    color: '#85C8FF',
    colorTexto: '#0A8BE8',
    fondoSuave: 'bg-[#EAF5FF]',
    textoClase: 'text-[#0A8BE8]',
    bordeClase: 'border-[#0A8BE8]/25',
  },
  {
    id: 'sin_llamada',
    accionRaw: 'Auto-regularización: sin llamada',
    cuadrante: 'leve',
    etiqueta: 'Aún no los llames',
    etiquetaCorta: 'Sin llamada',
    detalle: 'Tienen alta certeza de ponerse al día por sí solos',
    accionSugerida: 'Mantener silencio operativo para concentrar al equipo en cuotas prioritarias.',
    color: '#3DDC97',
    colorTexto: '#067647',
    fondoSuave: 'bg-[#ECFDF3]',
    textoClase: 'text-[#067647]',
    bordeClase: 'border-[#067647]/25',
  },
]

export const CATEGORIA_PREPAGADA = {
  id: 'prepagada',
  accionRaw: 'Prepagada al corte',
  cuadrante: 'leve',
  etiqueta: 'Prepagada',
  etiquetaCorta: 'Prepagada',
  detalle: 'Cuota saldada con anticipación',
  accionSugerida: 'Excluir de gestión y reconocer la puntualidad en Lizzo.',
  color: '#3DDC97',
  colorTexto: '#067647',
  fondoSuave: 'bg-[#ECFDF3]',
  textoClase: 'text-[#067647]',
  bordeClase: 'border-[#067647]/20',
}

export const MAPA_ACCION_RADAR = Object.fromEntries([
  ...CATEGORIAS_ATENCION.map((c) => [c.accionRaw, c]),
  [CATEGORIA_PREPAGADA.accionRaw, CATEGORIA_PREPAGADA],
])

export const CUADRANTES_RADAR = {
  costando: CATEGORIAS_ATENCION[1],
  crisis: CATEGORIAS_ATENCION[0],
  leve: CATEGORIAS_ATENCION[3],
  prioriza: CATEGORIAS_ATENCION[2],
}

export const TEXTOS_RADAR = {
  titulo: 'Radar preventivo en vivo',
  subtitulo: 'Cuanto más cerca del centro, mayor probabilidad de atraso.',
  ariaLabel: 'Radar de riesgo preventivo del 2 al 15 de noviembre',
  ayudaLeyenda: 'Haz clic en un cuadrante para filtrar la cola inferior',
  limpiarFiltro: 'Mostrar todos los cuadrantes',
  etiquetaSeleccion: 'Cuota seleccionada',
  vencimiento: 'Vencimiento',
  diasEstimados: 'Días estimados de atraso',
  certezaAuto: 'Certeza de auto-regularización',
  accionSugerida: 'Acción sugerida',
  botonCasos: 'Abrir en Casos',
  botonCelular: 'Ver en Celular',
  sinSeleccion: 'Selecciona un punto del radar o una cuota de la cola para revisar su detalle.',
  cargando: 'Cargando las cuotas del 2 al 15 de noviembre…',
}

export const TEXTOS_COLA = {
  etiqueta: 'Prioridad operativa',
  tituloVivo: 'Cola de atención del 2 al 15 de noviembre',
  subtituloVivo: 'Ordenada de mayor a menor probabilidad de atraso sobre clientes al día.',
  tituloCasos: 'Cola del día',
  subtituloCasos: 'Ordenada por prioridad de atención.',
  buscarPlaceholder: 'Buscar por código de cliente o número de cuota…',
  buscarCasosPlaceholder: 'Buscar por unidad o motivo…',
  todasCategorias: 'Todas',
  riesgoEtiqueta: 'Riesgo de atraso',
  cuotaEtiqueta: 'Cuota',
  venceEtiqueta: 'Vence',
  atrasoEtiqueta: 'Atraso est.',
  autoRegEtiqueta: 'Auto-reg.',
  vacio: 'No hay cuotas que coincidan con el filtro o búsqueda actual.',
  vacioCasos: 'No hay contratos con este filtro.',
  botonCasos: 'Casos',
  botonCelular: 'Celular',
  mostrarMas: 'Mostrar más cuotas',
  mostrandoDe: 'Mostrando',
  de: 'de',
  cuotas: 'cuotas',
}

export function claveCuota(cuota) {
  return `${cuota.codigo_cliente}-${cuota.n_cuota}`
}

export function categoriaDeCuota(cuota) {
  return MAPA_ACCION_RADAR[cuota.accion_recomendada] ?? CATEGORIAS_ATENCION[3]
}

export function cuadranteDeCuota(cuota) {
  return categoriaDeCuota(cuota).cuadrante
}

export function semanaDeCuota(cuota) {
  const fecha = String(cuota.fecha_esperada ?? '')
  return fecha <= '2026-11-08' ? 'semana1' : 'semana2'
}

const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

export function formatearFechaCorta(iso) {
  if (!iso || typeof iso !== 'string') return ''
  const partes = iso.split('-')
  if (partes.length !== 3) return iso
  const dia = Number(partes[2])
  const mes = MESES_CORTOS[Number(partes[1]) - 1] ?? partes[1]
  return `${dia} ${mes}`
}
