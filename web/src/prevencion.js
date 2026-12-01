export const PAGINA_PREVENCION = {
  insignia: 'Millennium · Lizzo',
  subtituloInsignia: 'Prevención temprana',
  tituloInicio: 'Prevenir antes del día 7 cuesta menos que ',
  tituloResalte: 'cobrar en mora',
  bajada:
    'Compa prioriza los 351 clientes al día con vencimientos del 2 al 15 de noviembre. Evita llamadas innecesarias y activa acuerdos o soporte técnico antes del punto de quiebre.',
  etiquetasHero: ['Cartera al día', 'Ventana 2–15 de noviembre', 'Sin 147 contratos en mora previa'],
  notaPieHero: 'Prioridad operativa sobre 702 cuotas activas',
  kpis: {
    principal: {
      etiqueta: 'Sin llamada humana',
      subtitulo: 'Cuotas con auto-regularización esperada',
      sufijo: '%',
    },
    secundarios: [
      { id: 'clientes', etiqueta: 'Clientes al día', subtitulo: 'Cartera sana evaluada' },
      { id: 'cuotas', etiqueta: 'Cuotas activas', subtitulo: 'Del 2 al 15 de noviembre' },
    ],
  },
  navegacion: [
    ['prevencion-distribucion', 'Distribución de cuotas'],
    ['titulo-prevencion', 'Protocolo en 4 etapas'],
    ['prevencion-explorador', 'Explorador de cuotas'],
    ['prevencion-piloto', 'Piloto de 4 semanas'],
    ['titulo-sim', 'Simulador de cupo'],
  ],
}

export const CARRILES_ACCION = [
  {
    id: 'Auto-regularización: sin llamada',
    filtroId: 'sin_llamada',
    etiquetaCorta: 'Auto-regularización sin llamada',
    filtroEtiqueta: 'Sin llamada',
    canal: 'Silencio operativo',
    prioridad: 'Baja intervención',
    color: '#0B1FA0',
    fondoSuave: 'bg-[#E7EEFF]',
    textoColor: 'text-[#0B1FA0]',
    borde: 'border-[#0B1FA0]/20',
    subtitulo: 'Ritmo estable y alta certeza de pago',
    descripcion: 'El conductor mantiene actividad saludable y regulariza su cuota sin requerir contacto humano.',
    accionSugerida: 'Conservar monitoreo pasivo y liberar cupo de llamadas para casos críticos.',
  },
  {
    id: 'Alerta prioritaria: fraccionamiento temprano / llamada',
    filtroId: 'fraccionamiento',
    etiquetaCorta: 'Fraccionamiento temprano',
    filtroEtiqueta: 'Fraccionamiento temprano',
    canal: 'Llamada consultiva',
    prioridad: 'Cupo prioritario',
    color: '#D9480F',
    fondoSuave: 'bg-[#FFF1EB]',
    textoColor: 'text-[#D9480F]',
    borde: 'border-[#D9480F]/25',
    subtitulo: 'Riesgo de quiebre antes del día 7',
    descripcion: 'Cuota en cupo prioritario con señales de caída operativa previa al vencimiento.',
    accionSugerida: 'Proponer pago parcial acotado antes del vencimiento para evitar atraso grave.',
  },
  {
    id: 'Preventiva: recordatorio día 4 / seguimiento',
    filtroId: 'recordatorio',
    etiquetaCorta: 'Recordatorio día 4',
    filtroEtiqueta: 'Recordatorio día 4',
    canal: 'WhatsApp y Lizzo',
    prioridad: 'Preventiva',
    color: '#F6B51E',
    fondoSuave: 'bg-[#FEF6E7]',
    textoColor: 'text-[#B54708]',
    borde: 'border-[#F6B51E]/40',
    subtitulo: 'Fricción moderada al cuarto día',
    descripcion: 'Desvío leve de ritmo que responde a una meta diaria clara enviada de forma automática.',
    accionSugerida: 'Enviar recordatorio guiado con meta diaria alcanzable en WhatsApp y Lizzo.',
  },
  {
    id: 'Monitoreo pasivo GPS',
    filtroId: 'monitoreo',
    etiquetaCorta: 'Monitoreo pasivo GPS',
    filtroEtiqueta: 'Monitoreo GPS',
    canal: 'Telemetría diaria',
    prioridad: 'Seguimiento',
    color: '#0A8BE8',
    fondoSuave: 'bg-[#EAF5FF]',
    textoColor: 'text-[#0A8BE8]',
    borde: 'border-[#0A8BE8]/25',
    subtitulo: 'Observación continua sin contacto',
    descripcion: 'La unidad opera dentro de márgenes normales y solo requiere lectura diaria de actividad.',
    accionSugerida: 'Vigilar voltaje y kilómetros diarios sin consumir horas del equipo.',
  },
  {
    id: 'Prepagada al corte',
    filtroId: 'prepagada',
    etiquetaCorta: 'Prepagada',
    filtroEtiqueta: 'Prepagada',
    canal: 'Cierre anticipado',
    prioridad: 'Cubierta',
    color: '#067647',
    fondoSuave: 'bg-[#ECFDF3]',
    textoColor: 'text-[#067647]',
    borde: 'border-[#067647]/20',
    subtitulo: 'Cuota saldada antes del corte',
    descripcion: 'El conductor ya cubrió el monto de la cuota con anticipación al calendario.',
    accionSugerida: 'Excluir de toda cola de gestión y reconocer puntualidad en Lizzo.',
  },
]

export const SECCION_DISTRIBUCION = {
  etiqueta: 'Distribución operativa',
  titulo: 'Cómo se reparten las 702 cuotas al día',
  texto:
    'Cada cuota del 2 al 15 de noviembre se asigna a una categoría según su riesgo de quiebre y certeza de auto-regularización.',
  etiquetaBarra: 'Proporción por categoría de atención',
  ayudaHover: 'Selecciona cualquier segmento para inspeccionar la regla y filtrar el explorador',
  botonFiltrar: 'Ver cuotas en el explorador',
}

export const PROTOCOLO_CARRILES = {
  etiqueta: 'Flujo de decisión',
  titulo: 'Protocolo progresivo en 4 etapas',
  texto:
    'Reglas operativas validadas para proteger al cliente al día, ahorrar llamadas y actuar antes de cruzar al atraso crítico.',
  carriles: [
    {
      paso: '01',
      ventana: 'Días 1–3',
      tag: 'Fricción leve',
      titulo: 'Evitar llamadas innecesarias',
      dato: '98.3%',
      datoEtiqueta: 'certeza de auto-regularización',
      canal: 'Silencio operativo',
      detalle:
        'Cuando el patrón semanal y el GPS muestran continuidad, el conductor regulariza solo sin desgaste del equipo.',
      accion: 'Mantener monitoreo pasivo sin llamada humana.',
      tono: 'azul',
    },
    {
      paso: '02',
      ventana: 'Día 4',
      tag: 'Caída operativa',
      titulo: 'Enviar meta diaria automática',
      dato: 'Día 4',
      datoEtiqueta: 'umbral de alerta preventiva',
      canal: 'WhatsApp y Lizzo',
      detalle:
        'Si la actividad cae antes de la cuota, Compa envía una meta diaria alcanzable para recuperar el ritmo.',
      accion: 'Activar recordatorio guiado antes del tramo crítico.',
      tono: 'ambar',
    },
    {
      paso: '03',
      ventana: 'Antes del día 7',
      tag: 'Alerta prioritaria',
      titulo: 'Ofrecer fraccionamiento temprano',
      dato: '3% vs 55%',
      datoEtiqueta: 'reincidencia temprana frente a tardía',
      canal: 'Llamada consultiva',
      detalle:
        'En el cupo prioritario, proponer un pago parcial acotado antes del vencimiento evita que la falta de liquidez escale a mora.',
      accion: 'Priorizar acuerdo preventivo antes del vencimiento.',
      tono: 'coral',
    },
    {
      paso: '04',
      ventana: 'Alerta eléctrica',
      tag: 'Parada técnica',
      titulo: 'Derivar a soporte o taller',
      dato: '< 10.5 V',
      datoEtiqueta: 'voltaje de batería en unidad',
      canal: 'Soporte técnico',
      detalle:
        'Una falla eléctrica detiene la unidad y corta el ingreso diario. Exigir pago inmediato agrava el problema sin resolver la causa.',
      accion: 'Canalizar a taller en lugar de cobranza.',
      tono: 'cielo',
    },
  ],
}

export const EXPLORADOR_CUOTAS = {
  etiqueta: 'Detalle operativo · 2–15 nov',
  titulo: 'Explorador de cuotas preventivas',
  texto:
    'Consulta cada cuota por cliente, filtra por acción recomendada y salta directo a su ficha en Casos o a la vista del conductor en Celular.',
  botonAbrir: 'Explorar las 702 cuotas del período',
  botonCerrar: 'Ocultar explorador de cuotas',
  buscarPlaceholder: 'Buscar por código de cliente…',
  columnas: [
    'Cliente',
    'Cuota',
    'Vencimiento',
    'Días estimados',
    'Auto-regularización',
    'Acción recomendada',
    'Acceso directo',
  ],
  vacio: 'Sin cuotas que coincidan con el filtro o búsqueda actual.',
}

export const PILOTO_VALIDACION = {
  etiqueta: 'Validación en operación',
  titulo: 'Piloto controlado de 4 semanas',
  texto:
    'Antes de escalar a toda la cartera, cada regla se contrasta en campo frente a la gestión tradicional.',
  metaEtiqueta: 'Objetivo del piloto',
  meta: 'Que menos unidades lleguen a 7 días de atraso y que cobranza dedique su tiempo a quien sí necesita apoyo.',
  pasos: [
    {
      numero: '01',
      tag: 'Muestra',
      titulo: 'Elegir',
      texto: 'Separar al azar los contratos en alerta de 4 semanas en dos grupos equivalentes.',
    },
    {
      numero: '02',
      tag: 'Intervención',
      titulo: 'Aplicar',
      texto: 'Un grupo opera con las 4 etapas de Compa y el otro mantiene la gestión habitual.',
    },
    {
      numero: '03',
      tag: 'Evaluación',
      titulo: 'Medir',
      texto: 'Comparar cuántas cuotas cruzan a 7 o más días de atraso y el tiempo invertido por asesor.',
    },
    {
      numero: '04',
      tag: 'Despliegue',
      titulo: 'Decidir',
      texto: 'Escalar únicamente las acciones que reduzcan la mora y liberen cupo operativo.',
    },
  ],
}
