import { cuadranteDe } from './componentes/comunes.jsx'
import { SUPUESTOS } from './programa.js'

export const CABECERA_CASOS = {
  insignia: 'Millennium · Lizzo',
  ventana: '2–15 nov',
  titulo: 'Gestión de casos',
  bajada:
    'Un caso es un cliente al día que Compa abre automáticamente cuando su próxima cuota entra en el cupo prioritario o presenta señal preventiva. También puedes abrir cualquier cliente manualmente para revisar sus dos cuotas.',
  reglaEntradaEtiqueta: 'Cómo entra un caso',
  reglaEntradaTexto: 'Compa prioriza el 20 % con mayor riesgo; el asesor revisa, acuerda o cierra.',
  buscarClienteEtiqueta: 'Buscar cliente',
  buscarClientePlaceholder: 'Código de cliente (CLI)…',
  selectorEstadoEtiqueta: 'Estado de atención',
  estadosFiltro: ['Todos', 'Pendientes', 'Crítico', 'Preventivo', 'Cerrados'],
  sugeridosEtiqueta: 'Sugeridos por Compa',
  sinResultadosCliente: 'No se encontraron clientes con ese criterio.',
  etiquetaCascada: 'Efecto cascada',
  limpiarCliente: 'Ver toda la cartera',
  etiquetaCasosActivos: 'casos en filtro',
}

export const TONOS_ETAPA = {
  azul: {
    etiqueta: 'bg-[#E7EEFF] text-[#0B1FA0] border-[#0B1FA0]/15',
    fondo: 'bg-[#F4F7FF]',
    borde: 'border-[#0B1FA0]/20',
    acento: 'text-[#0B1FA0]',
    punto: 'bg-[#0B1FA0]',
    hex: '#0B1FA0',
  },
  ambar: {
    etiqueta: 'bg-[#FEF6E7] text-[#B54708] border-[#F6B51E]/35',
    fondo: 'bg-[#FFFDF5]',
    borde: 'border-[#F6B51E]/35',
    acento: 'text-[#B54708]',
    punto: 'bg-[#F6B51E]',
    hex: '#F6B51E',
  },
  coral: {
    etiqueta: 'bg-[#FFF1EB] text-[#D9480F] border-[#D9480F]/25',
    fondo: 'bg-[#FFF8F5]',
    borde: 'border-[#D9480F]/25',
    acento: 'text-[#D9480F]',
    punto: 'bg-[#D9480F]',
    hex: '#D9480F',
  },
  critico: {
    etiqueta: 'bg-[#FEF3F2] text-[#B42318] border-[#B42318]/25',
    fondo: 'bg-[#FFF5F4]',
    borde: 'border-[#B42318]/25',
    acento: 'text-[#B42318]',
    punto: 'bg-[#B42318]',
    hex: '#B42318',
  },
  cielo: {
    etiqueta: 'bg-[#EAF5FF] text-[#0B1FA0] border-[#0B1FA0]/20',
    fondo: 'bg-[#F4FAFF]',
    borde: 'border-[#0B1FA0]/20',
    acento: 'text-[#0B1FA0]',
    punto: 'bg-[#0B1FA0]',
    hex: '#0B1FA0',
  },
  verde: {
    etiqueta: 'bg-[#ECFDF3] text-[#067647] border-[#067647]/20',
    fondo: 'bg-[#F4FBF7]',
    borde: 'border-[#067647]/20',
    acento: 'text-[#067647]',
    punto: 'bg-[#067647]',
    hex: '#067647',
  },
}

export const ETAPAS_PROTOCOLO = {
  friccion_leve: {
    id: 'friccion_leve',
    paso: 'Etapa 01',
    ventana: '0–3 días',
    titulo: 'Sin gestión telefónica',
    canal: 'Silencio operativo',
    tono: 'verde',
    consejo:
      'La certeza de auto-regularización es alta y la unidad mantiene ritmo estable. Conviene evitar la llamada para no generar desgaste.',
    guion:
      'Hola, ¿cómo estás? Te saludamos de Lizzo. Tu cuota sigue al día y vemos un excelente ritmo en tu vehículo, así que no necesitas responder este mensaje. Muchas gracias por tu puntualidad y ¡buena ruta!',
  },
  meta_dia_4: {
    id: 'meta_dia_4',
    paso: 'Etapa 02',
    ventana: 'Día 4',
    titulo: 'Recordatorio día 4',
    canal: 'WhatsApp y Lizzo',
    tono: 'ambar',
    consejo:
      'Al cuarto día con caída de ritmo conviene activar una meta diaria alcanzable por WhatsApp y Lizzo para recuperar el pago sin presión.',
    guion:
      'Hola, ¿cómo te va? Te saludamos desde Lizzo. Vimos que la semana estuvo más tranquila y armamos una meta diaria ligera para que completes tu cuota sin apuros antes del fin de semana. Muchas gracias por tu esfuerzo, ¡cuenta con nuestro apoyo!',
  },
  fraccionamiento: {
    id: 'fraccionamiento',
    paso: 'Etapa 03',
    ventana: 'Antes del día 7',
    titulo: 'Fraccionamiento temprano',
    canal: 'Llamada consultiva',
    tono: 'coral',
    consejo:
      'Esta alerta prioritaria requiere proponer fraccionamiento temprano antes del día 7 para evitar que la falta de liquidez escale a mora.',
    guion:
      'Hola, ¿cómo estás? Te saludamos de Lizzo. Queremos ayudarte a mantener tu cuenta al día antes del vencimiento: podemos dividir esta cuota con un fraccionamiento temprano para que abones una parte hoy y completes el saldo en tu mejor día. Muchas gracias por avisarnos.',
  },
  soporte_tecnico: {
    id: 'soporte_tecnico',
    paso: 'Etapa 04',
    ventana: 'Alerta eléctrica',
    titulo: 'Soporte técnico o taller',
    canal: 'Soporte técnico',
    tono: 'cielo',
    consejo:
      'Se detecta caída de voltaje bajo 10.5 V o parada operativa en la unidad. Corresponde derivar a soporte técnico o taller antes de gestionar cobranza.',
    guion:
      'Hola, ¿todo bien? Te saludamos de Lizzo. Vimos una alerta eléctrica en tu vehículo y queremos cuidar tu herramienta de trabajo antes que nada, por eso te derivamos con soporte técnico para revisar la batería en taller antes de ver tu cuota. Muchas gracias por tu tiempo.',
  },
}

export const PROTOCOLO_RESUMEN = [
  { id: 'friccion_leve', titulo: 'Sin gestión telefónica', ventana: '0–3 días' },
  { id: 'meta_dia_4', titulo: 'Recordatorio día 4', ventana: 'Día 4' },
  { id: 'fraccionamiento', titulo: 'Fraccionamiento temprano', ventana: 'Antes día 7' },
  { id: 'soporte_tecnico', titulo: 'Soporte técnico o taller', ventana: 'Taller' },
]

export function etiquetaAccionCorta(accion) {
  const texto = String(accion || '')
  if (texto.startsWith('Alerta prioritaria')) return 'Fraccionamiento temprano'
  if (texto.startsWith('Preventiva')) return 'Recordatorio día 4'
  if (texto.startsWith('Auto-regularización')) return 'Auto-regularización sin llamada'
  if (texto.startsWith('Monitoreo')) return 'Monitoreo pasivo GPS'
  if (texto.startsWith('Prepagada')) return 'Prepagada al corte'
  return texto || 'Seguimiento preventivo'
}

export function tonoPorAccion(accion) {
  const texto = String(accion || '')
  if (texto.startsWith('Alerta prioritaria')) return 'coral'
  if (texto.startsWith('Preventiva')) return 'ambar'
  if (texto.startsWith('Monitoreo')) return 'cielo'
  if (texto.startsWith('Prepagada')) return 'verde'
  return 'azul'
}

export function formatearFechaCorta(iso) {
  if (!iso || typeof iso !== 'string') return 'Sin fecha'
  const partes = iso.slice(0, 10).split('-')
  if (partes.length !== 3) return iso
  const meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
  const dia = Number(partes[2])
  const mes = meses[Number(partes[1]) - 1] ?? partes[1]
  return `${dia} ${mes}`
}

export function resumirDosCuotas(registrosCliente) {
  if (!Array.isArray(registrosCliente) || registrosCliente.length === 0) {
    return { cuota1: null, cuota2: null, hayCascada: false, deltaProb: 0, deltaDias: 0 }
  }

  const ordenadas = [...registrosCliente].sort((a, b) => {
    const fa = String(a.fecha_esperada || '')
    const fb = String(b.fecha_esperada || '')
    return fa.localeCompare(fb) || Number(a.n_cuota || 0) - Number(b.n_cuota || 0)
  })

  const cuota1 =
    ordenadas.find((c) => String(c.fecha_esperada || '') <= '2026-11-08') ?? ordenadas[0] ?? null
  const cuota2 =
    ordenadas.find((c) => c !== cuota1 && String(c.fecha_esperada || '') >= '2026-11-09') ??
    ordenadas[1] ??
    null

  if (!cuota1 || !cuota2) {
    return { cuota1, cuota2, hayCascada: false, deltaProb: 0, deltaDias: 0 }
  }

  const deltaProb = Number(cuota2.probabilidad || 0) - Number(cuota1.probabilidad || 0)
  const deltaDias =
    Number(cuota2.dias_atraso_esperados || 0) - Number(cuota1.dias_atraso_esperados || 0)
  const subeACritica =
    !String(cuota1.accion_recomendada || '').startsWith('Alerta prioritaria') &&
    String(cuota2.accion_recomendada || '').startsWith('Alerta prioritaria')

  const hayCascada = deltaProb >= 0.02 || deltaDias >= 0.35 || subeACritica

  return { cuota1, cuota2, hayCascada, deltaProb, deltaDias }
}

export function construirDatosGraficaCuotas(comparativa) {
  const { cuota1, cuota2, hayCascada, deltaProb } = comparativa
  if (!cuota1 || !cuota2) return null

  const p1 = Math.max(0, Math.min(100, Math.round(Number(cuota1.probabilidad || 0) * 100)))
  const p2 = Math.max(0, Math.min(100, Math.round(Number(cuota2.probabilidad || 0) * 100)))
  const deltaPts = Math.round(deltaProb * 100)

  const ancho = 360
  const alto = 112
  const padX = 48
  const padTop = 22
  const padBottom = 26
  const utilAlto = alto - padTop - padBottom

  const yDe = (pct) => padTop + ((100 - pct) / 100) * utilAlto
  const x1 = padX
  const x2 = ancho - padX
  const y1 = yDe(p1)
  const y2 = yDe(p2)
  const midX = (x1 + x2) / 2
  const rutaCurva = `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`
  const rutaArea = `${rutaCurva} L ${x2} ${alto - padBottom} L ${x1} ${alto - padBottom} Z`

  return {
    ancho,
    alto,
    padX,
    padTop,
    padBottom,
    x1,
    x2,
    y1,
    y2,
    p1,
    p2,
    deltaPts,
    hayCascada,
    rutaCurva,
    rutaArea,
    colorLinea: hayCascada ? '#D9480F' : p2 <= p1 ? '#067647' : '#0B1FA0',
    etiqueta1: `Cuota ${cuota1.n_cuota}`,
    etiqueta2: `Cuota ${cuota2.n_cuota}`,
  }
}

export function evaluarEtapaCaso(alerta, cuotasCliente = []) {
  const textoAlerta = [
    alerta?.motivo_principal,
    alerta?.otros_motivos,
    alerta?.accion_recomendada,
    alerta?.gestion,
    alerta?.codigos_motivo,
    alerta?.codigos_prevencion,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()

  if (/(voltaje|bater[ií]a|10\.5|taller|soporte|el[eé]ctric|parada)/.test(textoAlerta)) {
    return ETAPAS_PROTOCOLO.soporte_tecnico
  }

  const acciones = cuotasCliente.map((c) => String(c.accion_recomendada || ''))
  if (acciones.some((a) => a.startsWith('Alerta prioritaria'))) {
    return ETAPAS_PROTOCOLO.fraccionamiento
  }
  if (acciones.some((a) => a.startsWith('Preventiva'))) {
    return ETAPAS_PROTOCOLO.meta_dia_4
  }
  if (acciones.some((a) => a.startsWith('Auto-regularización') || a.startsWith('Monitoreo') || a.startsWith('Prepagada'))) {
    return ETAPAS_PROTOCOLO.friccion_leve
  }

  const cuadrante = alerta ? cuadranteDe(alerta) : 'leve'
  if (cuadrante === 'crisis') return ETAPAS_PROTOCOLO.fraccionamiento
  if (cuadrante === 'costando' || cuadrante === 'prioriza') return ETAPAS_PROTOCOLO.meta_dia_4
  return ETAPAS_PROTOCOLO.friccion_leve
}

export function construirTextoLizzoPlus(pg) {
  if (!pg) return null
  const rachaTexto = `${pg.racha} ${pg.racha === 1 ? 'cuota puntual' : 'cuotas puntuales'} seguidas`
  const base = `Va en la cuota ${pg.cuota} de ${SUPUESTOS.plazo} y lleva ${rachaTexto}.`

  let detalle = ''
  if (pg.nivel.numero === 0) {
    detalle = 'No aplica a beneficios Lizzo+ por historial de mora o riesgo alto.'
  } else if (pg.ciclo.enJuego) {
    const siPaga =
      pg.ciclo.siPaga.tipo === 'sube'
        ? `sube a ${pg.ciclo.siPaga.nombre}`
        : `se mantiene en ${pg.ciclo.siPaga.nombre}`
    const siNoPaga =
      pg.ciclo.siNoPaga.tipo === 'baja'
        ? `baja a ${pg.ciclo.siNoPaga.nombre}`
        : `se queda en ${pg.ciclo.siNoPaga.nombre}`
    detalle = `Esta cuota decide su nivel porque si paga a tiempo ${siPaga} y con atraso ${siNoPaga}.`
  } else if (pg.siguiente) {
    const faltanTxt = pg.faltan === 1 ? 'falta 1 cuota' : `faltan ${pg.faltan} cuotas`
    const meta = pg.siguiente.titulo.charAt(0).toLowerCase() + pg.siguiente.titulo.slice(1)
    detalle = `Le ${faltanTxt} puntuales para alcanzar ${meta}.`
  }

  return {
    nivelNumero: pg.nivel.numero,
    nivelNombre: pg.nivel.nombre,
    resumen: base,
    detalle,
  }
}

export function construirAlertaDesdeCuotas(codigoCliente, cuotasCliente) {
  if (!cuotasCliente?.length) return null
  const { cuota1, cuota2, hayCascada } = resumirDosCuotas(cuotasCliente)
  const principal =
    [cuota1, cuota2]
      .filter(Boolean)
      .sort((a, b) => Number(b.probabilidad || 0) - Number(a.probabilidad || 0))[0] ?? cuotasCliente[0]

  const prob = Number(principal.probabilidad || 0)
  const dias = Number(principal.dias_atraso_esperados || 0)
  const autoReg = Number(principal.prob_autoregularizacion_3d || 0)
  const accion = String(principal.accion_recomendada || '')

  let nivel = 'Bajo'
  let capacidad = 'Alta'
  let voluntad = 'Alta'
  let cuadrante = 'Riesgo leve'
  let canal = 'Silencio operativo'
  let responsable = 'Monitoreo automático'
  let momento = 'Sin contacto necesario'
  let revision = false

  if (accion.startsWith('Alerta prioritaria')) {
    nivel = prob >= 0.7 ? 'Crítico' : 'Alto'
    capacidad = 'Baja'
    voluntad = 'Baja'
    cuadrante = 'Crisis'
    canal = 'Llamada consultiva'
    responsable = 'Asesor de cobranzas'
    momento = 'Antes del día 7'
    revision = true
  } else if (accion.startsWith('Preventiva')) {
    nivel = 'Preventivo'
    capacidad = 'Baja'
    voluntad = 'Alta'
    cuadrante = 'Le está costando'
    canal = 'WhatsApp y Lizzo'
    responsable = 'Compa automático'
    momento = 'Al cuarto día'
  } else if (accion.startsWith('Monitoreo')) {
    nivel = 'Moderado'
    capacidad = 'Alta'
    voluntad = 'Baja'
    cuadrante = 'No prioriza el pago'
    canal = 'Telemetría diaria'
    responsable = 'Monitoreo GPS'
    momento = 'Seguimiento continuo'
  }

  const etapa = evaluarEtapaCaso({ cuadrante, capacidad_pago: capacidad, voluntad_pago: voluntad }, cuotasCliente)

  return {
    codigo_cliente: codigoCliente,
    codigo_unidad: codigoCliente,
    num_cuota: principal.n_cuota,
    fecha_esperada: principal.fecha_esperada,
    semana_iso: '2026-11',
    probabilidad_atraso: prob,
    nivel_riesgo: nivel,
    capacidad_pago: capacidad,
    voluntad_pago: voluntad,
    cuadrante,
    gestion: etapa.titulo,
    motivo_principal: hayCascada
      ? 'El riesgo sube entre la primera y la segunda cuota dentro de la ventana del 2 al 15 de noviembre.'
      : `Estimación de ${dias.toFixed(1)} días de atraso con ${Math.round(autoReg * 100)}% de certeza de auto-regularización.`,
    otros_motivos: '',
    accion_recomendada: etapa.consejo,
    canal,
    responsable,
    momento_contacto: momento,
    requiere_revision_humana: revision,
    mensaje_conductor: etapa.guion,
    medidas_preventivas: [
      `Cuota ${principal.n_cuota} con vencimiento el ${formatearFechaCorta(principal.fecha_esperada)}`,
      `Certeza de auto-regularización estimada en ${Math.round(autoReg * 100)}%`,
      hayCascada ? 'Intervenir antes de la segunda cuota para cortar el efecto cascada' : 'Mantener seguimiento en la ventana activa',
    ].join(' | '),
    codigos_prevencion: accion.startsWith('Alerta prioritaria') ? 'cuota_flexible,reprogramar_antes' : '',
    esSintetica: true,
  }
}

export const TEXTOS_FICHA = {
  vacia: 'Elige una unidad del buscador superior para revisar sus dos cuotas y su plan de acción.',
  etiquetaUnidad: 'Unidad evaluada',
  etiquetaCliente: 'Cliente',
  subtituloProbabilidad: 'Riesgo de atraso',
  subtituloCuotaActiva: 'Cuota activa',
  botonPerfil: 'Ver perfil completo del vehículo',
  tituloCuotas: 'Comparativa de dos cuotas',
  subtituloCuotas: 'Ventana activa del 2 al 15 de noviembre',
  semana1Etiqueta: 'Cuota 1 · 2–8 nov',
  semana2Etiqueta: 'Cuota 2 · 9–15 nov',
  sinVencimientoTramo: 'Sin vencimiento en este tramo',
  tituloGraficaCuotas: 'Probabilidad de atraso de 7 o más días por cuota',
  subtituloGraficaCascada: 'Aumento de riesgo hacia la segunda semana',
  subtituloGraficaEstable: 'Evolución proyectada de riesgo en la quincena',
  cascadaTitulo: 'Alerta de efecto cascada',
  cascadaTexto:
    'El riesgo de atraso de 7 o más días sube hacia la segunda cuota. Conviene intervenir antes del segundo vencimiento para evitar mora acumulada.',
  etiquetaDeltaPositivo: 'pp más de riesgo en cuota 2',
  sinCuotasVentana: 'Este contrato no tiene cuotas programadas dentro de la ventana del 2 al 15 de noviembre.',
  etiquetaCuota: 'Cuota',
  etiquetaVencimiento: 'Vencimiento',
  etiquetaProbabilidad: 'Riesgo de atraso de 7+ días',
  etiquetaDias: 'Atraso estimado',
  sufijoDias: 'días',
  etiquetaAutoReg: 'Certeza de pago en 3 días o menos',
  etiquetaAccion: 'Acción recomendada',
  tituloDiagnostico: 'Diagnóstico operativo',
  subtituloDiagnostico: 'Capacidad de pago y señales de la unidad',
  tituloCuadrante: 'Matriz de capacidad y voluntad',
  ejePagaTiempo: 'Paga a tiempo',
  ejeVieneAtrasando: 'Viene atrasándose',
  ejeBajoActividad: 'Bajó su actividad',
  ejeTrabajaNormal: 'Trabaja normal',
  tituloMotivos: 'Señales detectadas',
  etiquetaMotivoPrincipal: 'Señal principal',
  etiquetaMotivoSecundario: 'Señal complementaria',
  tituloMedidas: 'Acciones para evitar el atraso',
  tituloDetallesOperativos: 'Asignación operativa',
  etiquetaAccionOperativa: 'Acción operativa',
  etiquetaCanal: 'Canal',
  etiquetaResponsable: 'Responsable',
  etiquetaMomento: 'Momento de contacto',
  valorSinContacto: 'Sin contacto',
  etiquetaRevision: 'Revisión humana',
  valorRevisionSi: 'Sí, antes de actuar',
  valorRevisionNo: 'No requerida',
  tituloPanelAccion: 'Protocolo y seguimiento',
  subtituloPanelAccion: 'Etapa asignada en protocolo de cuatro pasos',
  tituloProtocolo4Etapas: 'Protocolo en 4 etapas',
  mensajeAprobadoConsejo: 'El mensaje quedó aprobado. Puedes continuar con la siguiente unidad.',
  etiquetaLizzo: 'Lizzo+',
  tituloMensaje: 'Borrador para WhatsApp',
  pieBorrador: 'Editable antes de aprobar el envío',
  botonAprobar: 'Aprobar mensaje',
  mensajeAprobado: 'Mensaje aprobado para envío',
  sinMensajeAuto: 'Este caso requiere gestión humana directa antes de enviar mensajes automáticos.',
  respuestaConductor: 'Respuesta del conductor',
  pendienteConfirmacion: 'Pendiente de confirmación por un asesor.',
  botonCelular: 'Abrir vista en celular',
}

export const TEXTOS_PERFIL = {
  subtituloProbabilidad: 'Probabilidad estimada de atraso',
  botonCerrar: 'Cerrar',
  cargando: 'Cargando el perfil de la unidad…',
  tituloCuotasVentana: 'Cuotas en ventana activa',
  detalleCuotasVentana: 'Comparativa de las dos cuotas del 2 al 15 de noviembre.',
  etiquetaCuota: 'Cuota',
  sufijoDiasEst: 'días est.',
  tituloTelemetriaSintetica: 'Telemetría de unidad',
  detalleTelemetriaSintetica: 'Resumen operativo en la ventana del 2 al 15 de noviembre.',
  textoTelemetriaSintetica:
    'Esta unidad proviene de la evaluación en vivo por cuota y no cuenta con serie diaria histórica cargada en el modo sin conexión.',
  bloqueActividad: {
    titulo: 'Actividad día a día',
    detalle: 'Kilómetros recorridos durante las cuatro semanas previas al vencimiento.',
    sinDatos: 'No hay registros diarios de GPS disponibles para esta unidad.',
    resumenInicio: 'Esta semana recorrió',
    unidadKmDia: 'km por día',
    resumenAntes: 'y antes promediaba',
    unidadKm: 'km',
    bajoPrefix: 'Bajó',
    subioPrefix: 'Subió',
    ritmoEstable: 'Mantiene su ritmo habitual.',
    etiquetaUltimos7: 'Últimos 7 días',
    etiquetaPromedioPrevio: 'Su promedio previo',
    sufijoViajes: 'viajes',
    notaSinSenal:
      'Las barras rayadas indican días sin señal del equipo GPS y no significan que la unidad estuvo detenida.',
    ariaGrafica: 'Kilómetros recorridos por día en las últimas cuatro semanas',
  },
  bloqueHistorial: {
    titulo: 'Historial semana a semana',
    detalle: 'Riesgo estimado y resultado registrado en cuotas anteriores.',
    etiquetaSemana: 'Semana',
    etiquetaRiesgo: 'Riesgo estimado',
    estadoGestion: 'En gestión',
    estadoAtraso: 'Con atraso',
    estadoAlDia: 'Al día',
  },
  bloqueHorarios: {
    titulo: 'Horarios de trabajo',
    detalle: 'Distribución de actividad por turno y kilómetros según el día de la semana.',
    mejorDiaInicio: 'Su mejor día es el',
    mejorDiaFin: 'un buen momento para acordar el pago al día siguiente.',
  },
  bloqueComparacion: {
    titulo: 'Comparación con la flota',
    detalle: 'Indicadores clave de la unidad frente al promedio de la macrozona.',
    etiquetaFlota: 'Flota',
    peorQueInicio: 'Peor que el',
    peorQueFin: 'de la flota',
  },
  notaPrivacidad:
    'Por protección de datos personales, este perfil no muestra ubicaciones ni rutas exactas, únicamente indicadores agregados de actividad.',
}
