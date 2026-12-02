import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AnimatePresence,
  animate,
  motion,
  useInView,
  useScroll,
  useSpring,
} from 'motion/react'
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Download,
  FileSpreadsheet,
  Layers,
  MapPin,
  Search,
  ShieldAlert,
  Sparkles,
  Target,
  TrendingUp,
  Zap,
} from 'lucide-react'
import { csvDesdeRegistros, csvDesdeRegistrosCuotas, obtenerEntregable, obtenerEntregableCuotas } from '../api.js'
import {
  AL_DIA,
  ALCANCE,
  BLOQUES_HALLAZGOS,
  CAMBIO_ZONA,
  COMPARACIONES,
  IMPACTO,
  MITOS_Y_DESCARTES,
  NUEVAS_RELACIONES,
  PAGINA_RESULTADOS,
  ZONAS,
} from '../hallazgos.js'
import { InteractiveHoverButton } from '@/components/ui/interactive-hover-button'

// Paleta ejecutiva fiel al sistema visual de Compa / Millennium
const RIESGO = '#D9480F'
const CRITICO = '#B42318'
const REFERENCIA = '#2F5BD3'
const POSITIVO = '#067647'
const NIVELES = { Crítico: '#B42318', Alto: '#B54708', Moderado: '#2F5BD3', Bajo: '#7D88AD' }
const EASE_OUT = [0.22, 1, 0.36, 1]
const pct = (v, d = 1) => `${Number(v).toFixed(d)}%`

// Contador animado que se reactiva cada vez que entra en el viewport al hacer scroll
function NumeroAnimado({ valor, decimales = 0, sufijo = '', prefijo = '' }) {
  const ref = useRef(null)
  const enVista = useInView(ref, { once: false, amount: 0.3 })
  const [mostrar, setMostrar] = useState(0)

  useEffect(() => {
    if (!enVista) {
      setMostrar(0)
      return undefined
    }
    const ctrl = animate(0, Number(valor), {
      duration: 1.05,
      ease: EASE_OUT,
      onUpdate: (v) => setMostrar(v),
    })
    return () => ctrl.stop()
  }, [enVista, valor])

  const formateado =
    decimales > 0
      ? mostrar.toFixed(decimales)
      : Math.round(mostrar).toLocaleString('es-PE')

  return (
    <span ref={ref} className="tabular-nums">
      {prefijo}
      {formateado}
      {sufijo}
    </span>
  )
}

// Luces ambientales autónomas y tenues para dar vida a cada banda sin restar contraste
function LucesAmbientales({ variante = 'oscura' }) {
  const presets = {
    oscura: {
      a: 'radial-gradient(circle, rgba(246, 181, 30, 0.34) 0%, rgba(246, 181, 30, 0.08) 52%, transparent 76%)',
      b: 'radial-gradient(circle, rgba(133, 200, 255, 0.26) 0%, rgba(47, 91, 211, 0.12) 52%, transparent 76%)',
    },
    clara: {
      a: 'radial-gradient(circle, rgba(246, 181, 30, 0.24) 0%, rgba(246, 181, 30, 0.06) 54%, transparent 78%)',
      b: 'radial-gradient(circle, rgba(47, 91, 211, 0.16) 0%, rgba(133, 200, 255, 0.06) 54%, transparent 78%)',
    },
    ambar: {
      a: 'radial-gradient(circle, rgba(246, 181, 30, 0.32) 0%, rgba(246, 181, 30, 0.08) 54%, transparent 78%)',
      b: 'radial-gradient(circle, rgba(217, 72, 15, 0.16) 0%, rgba(246, 181, 30, 0.06) 54%, transparent 78%)',
    },
    coral: {
      a: 'radial-gradient(circle, rgba(217, 72, 15, 0.18) 0%, rgba(246, 181, 30, 0.08) 54%, transparent 78%)',
      b: 'radial-gradient(circle, rgba(47, 91, 211, 0.16) 0%, rgba(133, 200, 255, 0.06) 54%, transparent 78%)',
    },
  }
  const { a, b } = presets[variante] || presets.oscura

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <motion.div
        animate={{
          x: [-80, 180, 40, -120, -80],
          y: [-40, 70, 140, 20, -40],
          scale: [1, 1.18, 0.94, 1.1, 1],
        }}
        transition={{ duration: 15, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -top-24 left-[12%] size-[460px] rounded-full blur-[72px]"
        style={{ background: a }}
      />
      <motion.div
        animate={{
          x: [90, -160, -30, 140, 90],
          y: [60, -50, -120, 30, 60],
          scale: [1.06, 0.92, 1.15, 0.98, 1.06],
        }}
        transition={{ duration: 19, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -right-[6%] -bottom-24 size-[500px] rounded-full blur-[80px]"
        style={{ background: b }}
      />
    </div>
  )
}

function paginasVisibles(actual, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  const lista = [1]
  if (actual > 3) lista.push('...')
  for (let p = Math.max(2, actual - 1); p <= Math.min(total - 1, actual + 1); p += 1) {
    lista.push(p)
  }
  if (actual < total - 2) lista.push('...')
  lista.push(total)
  return lista
}

// ============================================================================
// 1. HERO EJECUTIVO DE EXTREMO A EXTREMO (Cursor-reactive + Problema/Solución/Impacto)
// ============================================================================
function HeroEjecutivo({ seccionActiva, onNavegar, onProbarEnMvp }) {
  const pilares = [
    {
      etiqueta: '01 · El problema',
      titulo: 'Mora oculta y desgaste en llamadas',
      detalle: 'Los clientes al día representan el 65.9% de la cartera y no muestran alertas previas en pagos; llamar sin prioridad desperdicia cupos.',
      color: 'text-[#FFB49A]',
      borde: 'border-[#D9480F]/40 bg-[#D9480F]/12',
      icono: ShieldAlert,
    },
    {
      etiqueta: '02 · La solución',
      titulo: 'IA + telemetría GPS diaria',
      detalle: 'Cruce diario de actividad vehicular, turnos, voltaje y hábitos de pago antes de cada vencimiento.',
      color: 'text-[#FDE68A]',
      borde: 'border-[#F6B51E]/45 bg-[#F6B51E]/12',
      icono: Zap,
    },
    {
      etiqueta: '03 · El impacto',
      titulo: '71.1% de mora capturada en el Top 20%',
      detalle: '82.9% de efectividad por contacto, 9 contratos más rescatados cada quincena y 20.9% menos alertas en falso con el mismo equipo.',
      color: 'text-[#6CE9A6]',
      borde: 'border-[#067647]/40 bg-[#067647]/15',
      icono: TrendingUp,
    },
  ]

  return (
    <section className="banda relative w-full overflow-hidden text-white">
      <LucesAmbientales variante="oscura" />

      <div className="relative mx-auto max-w-[1440px] px-5 pt-10 pb-12 sm:px-8 lg:px-14 lg:pt-14 lg:pb-16">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: EASE_OUT }}
            className="lg:col-span-7"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-semibold tracking-wide text-white/90 backdrop-blur-md">
              <span className="size-2 rounded-full bg-[#F6B51E] shadow-[0_0_10px_#F6B51E]" />
              {PAGINA_RESULTADOS.insignia} · Resumen ejecutivo
            </span>

            <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.03] tracking-[-0.03em] text-white sm:text-5xl lg:text-[3.55rem]">
              {PAGINA_RESULTADOS.tituloInicio}{' '}
              <span className="bg-gradient-to-r from-[#F6B51E] via-[#FDE68A] to-[#85C8FF] bg-clip-text text-transparent">
                {PAGINA_RESULTADOS.tituloResalte}
              </span>
            </h1>

            <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/78 sm:text-lg">
              {PAGINA_RESULTADOS.bajada}
            </p>
          </motion.div>

          {/* Cifras de alcance en la esquina superior derecha */}
          <motion.dl
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1, ease: EASE_OUT }}
            className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-5 lg:grid-cols-2"
          >
            {[
              { valor: ALCANCE.contratos, label: 'Contratos auditados', sufijo: '' },
              { valor: ALCANCE.cuotas, label: 'Cuotas analizadas', sufijo: '' },
              { valor: ALCANCE.diasGps, label: 'Días de telemetría GPS', sufijo: '' },
              { valor: ALCANCE.tasaBase, label: 'Tasa base de mora · ≥ 7 días', sufijo: '%', dec: 2 },
            ].map((m) => (
              <div
                key={m.label}
                className="group rounded-2xl border border-white/12 bg-white/[0.06] px-4 py-3.5 backdrop-blur-md transition-colors hover:border-white/25 hover:bg-white/[0.11]"
              >
                <dt className="text-[11px] font-medium text-white/65">{m.label}</dt>
                <dd className="mt-1 font-display text-2xl font-extrabold text-white sm:text-[1.75rem]">
                  <NumeroAnimado valor={m.valor} decimales={m.dec || 0} sufijo={m.sufijo} />
                </dd>
              </div>
            ))}
          </motion.dl>
        </div>

        {/* Trilogía Ejecutiva: Problema -> Solución -> Impacto */}
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {pilares.map((p, idx) => {
            const Icono = p.icono
            return (
              <motion.div
                key={p.etiqueta}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.16 + idx * 0.08, ease: EASE_OUT }}
                className={`rounded-2xl border p-5 backdrop-blur-md transition-transform duration-300 hover:-translate-y-1 ${p.borde}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-[11px] font-bold uppercase tracking-wider ${p.color}`}>{p.etiqueta}</span>
                  <Icono className={`size-4 ${p.color}`} />
                </div>
                <h2 className="mt-2 font-display text-lg font-bold text-white">{p.titulo}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-white/75">{p.detalle}</p>
                {idx === 1 && onProbarEnMvp && (
                  <button
                    type="button"
                    onClick={() =>
                      onProbarEnMvp({
                        vista: 'casos',
                        ancla: 'ficha-gestion',
                        criterio: 'gestion',
                        boton: 'Probar gestión en Casos',
                        guia: 'Panel de gestión del asesor: revisa el guion sugerido, edítalo si hace falta y aprueba el mensaje para el conductor.',
                      })
                    }
                    className="mt-3.5 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#F6B51E] px-3.5 py-1.5 text-xs font-bold text-[#070F3F] shadow-sm transition-all hover:bg-[#FDE68A]"
                  >
                    Probar la solución en Compa
                    <ArrowRight className="size-3.5" />
                  </button>
                )}
              </motion.div>
            )
          })}
        </div>

        {/* Navegación rápida dentro del Hero */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/12 pt-5">
          <nav aria-label="Secciones de resultados" className="flex flex-wrap gap-2">
            {PAGINA_RESULTADOS.navegacion.map(([id, texto]) => {
              const activa = seccionActiva === id
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onNavegar(id)}
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all ${
                    activa
                      ? 'bg-[#F6B51E] text-[#070F3F] shadow-[0_8px_24px_-8px_rgba(246,181,30,0.65)]'
                      : 'border border-white/15 bg-white/8 text-white/85 hover:bg-white/16 hover:text-white'
                  }`}
                >
                  {texto}
                  <ArrowRight className="size-3.5" />
                </button>
              )
            })}
          </nav>
          <p className="text-xs text-white/60">
            Evaluación sobre <span className="font-semibold text-white/90">994 cuotas</span> · del 12 al 25 de octubre · anticipación previa al vencimiento
          </p>
        </div>
      </div>
    </section>
  )
}

// ============================================================================
// 2. BARRA FLOTANTE DE PROGRESO Y NAVEGACIÓN POR SCROLL
// ============================================================================
function BarraProgresoEjecutiva({ seccionActiva, onNavegar }) {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 180, damping: 30, restDelta: 0.001 })

  return (
    <div className="sticky top-[74px] z-30 border-b border-tinta/10 bg-white/82 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-5 py-2.5 sm:px-8 lg:px-14">
        <div className="flex items-center gap-2 text-xs font-semibold text-tinta">
          <span className="size-2 rounded-full bg-marca" />
          <span>Millennium · Lizzo — Resultados ejecutivos</span>
        </div>
        <nav className="flex flex-wrap items-center gap-1.5" aria-label="Navegación rápida">
          {PAGINA_RESULTADOS.navegacion.map(([id, texto]) => {
            const activa = seccionActiva === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => onNavegar(id)}
                className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  activa ? 'bg-tinta text-white' : 'text-niebla hover:bg-fondo hover:text-tinta'
                }`}
              >
                {texto}
              </button>
            )
          })}
        </nav>
      </div>
      <motion.div
        aria-hidden
        className="h-[2.5px] w-full origin-left bg-gradient-to-r from-[#2F5BD3] via-[#0A8BE8] to-[#F6B51E]"
        style={{ scaleX }}
      />
    </div>
  )
}

// ============================================================================
// 3. ENTREGABLES OFICIALES (Comparativa espacial + barra animada + tabla)
// ============================================================================
function PanelEntregable({
  etiqueta,
  titulo,
  descripcion,
  nota,
  datos,
  error,
  urlDescarga,
  nombreArchivoFallback,
  csvFallback,
  kpis,
  columnasTabla,
  buscarPlaceholder,
  filtrarRegistro,
  claveFila,
  textoBoton,
  acentoSuperior,
}) {
  const [busqueda, setBusqueda] = useState('')
  const [pagina, setPagina] = useState(1)
  const [abierto, setAbierto] = useState(false)
  const [nivelHover, setNivelHover] = useState(null)

  const filtrados = useMemo(() => {
    if (!datos?.registros) return []
    const q = busqueda.trim().toLowerCase()
    return q ? datos.registros.filter((r) => filtrarRegistro(r, q)) : datos.registros
  }, [datos, busqueda, filtrarRegistro])

  async function descargar() {
    if (!datos) return
    if (datos.enLinea) {
      try {
        const res = await fetch(urlDescarga)
        const tipo = res.headers.get('content-type') || ''
        if (res.ok && tipo.includes('text/csv')) {
          const blob = await res.blob()
          const url = URL.createObjectURL(blob)
          const a = document.createElement('a')
          a.href = url
          a.download = nombreArchivoFallback
          a.click()
          URL.revokeObjectURL(url)
          return
        }
      } catch {
        // Fallback local si la API no responde con CSV válido
      }
    }
    const blob = new Blob([csvFallback(datos.registros)], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = nombreArchivoFallback
    a.click()
    URL.revokeObjectURL(url)
  }

  if (error) {
    return (
      <div className="rounded-3xl border border-coral/25 bg-white/90 p-6 text-sm text-coral backdrop-blur-md">
        No se pudo cargar {titulo}: {error}
      </div>
    )
  }
  if (!datos) {
    return (
      <div className="grid gap-3 rounded-3xl border border-tinta/10 bg-white/80 p-6 sm:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="esqueleto h-20 rounded-2xl" />
        ))}
      </div>
    )
  }

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA))
  const paginaActual = Math.min(pagina, totalPaginas)
  const inicio = (paginaActual - 1) * POR_PAGINA
  const filasPagina = filtrados.slice(inicio, inicio + POR_PAGINA)
  const indices = paginasVisibles(paginaActual, totalPaginas)
  const totalReg = Math.max(1, datos.registros.length)
  const conteoNiveles = ['Crítico', 'Alto', 'Moderado', 'Bajo'].map((niv) => {
    const cantidad = datos.registros.filter((r) => r.nivel_riesgo === niv).length
    return { nivel: niv, cantidad, pct: (cantidad / totalReg) * 100 }
  })

  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: false, amount: 0.15 }}
      transition={{ duration: 0.5, ease: EASE_OUT }}
      className="relative flex min-w-0 flex-col overflow-hidden rounded-3xl border border-tinta/10 bg-white/88 shadow-[0_24px_60px_-36px_rgba(7,15,63,0.32)] backdrop-blur-xl"
    >
      <div className={`h-1.5 w-full ${acentoSuperior}`} />
      <div className="p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <span className="inline-flex items-center gap-2 rounded-full bg-fondo px-3 py-1 text-[11px] font-bold text-tinta/85">
              <FileSpreadsheet className="size-3.5 text-marca" />
              {etiqueta}
            </span>
            <h3 className="mt-3 font-display text-2xl font-extrabold leading-tight text-tinta sm:text-[1.65rem]">
              {titulo}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-niebla">{descripcion}</p>
            {nota && <p className="mt-1.5 text-xs font-medium text-tinta/70">{nota}</p>}
          </div>
          <InteractiveHoverButton onClick={descargar} className="w-auto shrink-0 px-5 py-2.5 text-xs font-bold">
            <span className="inline-flex items-center gap-1.5">
              <Download className="size-3.5" />
              {textoBoton}
            </span>
          </InteractiveHoverButton>
        </div>

        {/* KPIs ejecutivos */}
        <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {kpis.map(([t, v]) => (
            <div
              key={t}
              className="rounded-2xl border border-tinta/6 bg-gradient-to-br from-fondo/90 to-white px-4 py-3 transition-colors hover:border-marca/25"
            >
              <dt className="text-[11px] font-medium text-niebla">{t}</dt>
              <dd className="mt-1 font-display text-xl font-extrabold tabular-nums text-tinta">{v}</dd>
            </div>
          ))}
        </dl>

        {/* Barra de distribución de riesgo animada e interactiva */}
        <div className="mt-6 rounded-2xl border border-tinta/6 bg-fondo/55 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-tinta">Distribución de riesgo en la cartera</span>
            <span className="text-[11px] font-medium text-niebla">
              {nivelHover ? `${nivelHover.nivel}: ${nivelHover.cantidad} · ${nivelHover.pct.toFixed(1)}%` : 'Pasa el cursor por cada tramo'}
            </span>
          </div>
          <div className="mt-3 flex h-3.5 overflow-hidden rounded-full bg-gris-claro p-0.5">
            {conteoNiveles.map((item) => (
              <motion.div
                key={item.nivel}
                initial={{ scaleX: 0 }}
                whileInView={{ scaleX: 1 }}
                viewport={{ once: false, amount: 0.2 }}
                transition={{ duration: 0.7, ease: EASE_OUT }}
                onMouseEnter={() => setNivelHover(item)}
                onMouseLeave={() => setNivelHover(null)}
                className="h-full origin-left cursor-pointer first:rounded-l-full last:rounded-r-full transition-opacity"
                style={{
                  width: `${item.pct}%`,
                  background: NIVELES[item.nivel],
                  opacity: nivelHover && nivelHover.nivel !== item.nivel ? 0.38 : 1,
                }}
              />
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-niebla">
            {conteoNiveles.map((item) => (
              <button
                key={item.nivel}
                type="button"
                onMouseEnter={() => setNivelHover(item)}
                onMouseLeave={() => setNivelHover(null)}
                className="inline-flex cursor-pointer items-center gap-1.5 tabular-nums transition-opacity"
                style={{ opacity: nivelHover && nivelHover.nivel !== item.nivel ? 0.5 : 1 }}
              >
                <span className="size-2.5 rounded-full" style={{ background: NIVELES[item.nivel] }} />
                <span>{item.nivel}:</span>
                <b className="text-tinta">{item.cantidad}</b>
                <span className="text-[11px] text-niebla/80">· {item.pct.toFixed(0)}%</span>
              </button>
            ))}
          </div>
        </div>

        {/* Desplegable de registros con AnimatePresence */}
        <div className="mt-6 border-t border-tinta/10 pt-4">
          <button
            type="button"
            onClick={() => setAbierto((v) => !v)}
            aria-expanded={abierto}
            className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl bg-fondo px-4 py-3 text-left text-xs font-bold text-tinta transition-colors hover:bg-acento/20"
          >
            <span>{abierto ? 'Ocultar detalle de registros' : `Ver detalle de los ${datos.registros.length.toLocaleString('es-PE')} registros`}</span>
            <ChevronDown className={`size-4 shrink-0 text-tinta/70 transition-transform duration-200 ${abierto ? 'rotate-180' : ''}`} />
          </button>

          <AnimatePresence initial={false}>
            {abierto && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.28, ease: EASE_OUT }}
                className="overflow-hidden"
              >
                <div className="pt-4">
                  <div className="flex flex-wrap items-center justify-end gap-2.5">
                    <div className="relative w-full sm:w-64">
                      <Search className="pointer-events-none absolute top-1/2 left-3.5 size-3.5 -translate-y-1/2 text-niebla" />
                      <input
                        value={busqueda}
                        onChange={(ev) => {
                          setBusqueda(ev.target.value)
                          setPagina(1)
                        }}
                        placeholder={buscarPlaceholder}
                        aria-label={buscarPlaceholder}
                        className="w-full rounded-full border border-tinta/12 bg-fondo py-1.5 pr-4 pl-9 text-xs outline-none transition-shadow focus:ring-2 focus:ring-[#85C8FF]"
                      />
                    </div>
                  </div>

                  <div className="mt-3 overflow-x-auto rounded-2xl border border-tinta/10 bg-white">
                    <table className="w-full whitespace-nowrap text-left text-xs">
                      <thead className="bg-fondo text-[11px] text-niebla">
                        <tr>
                          {columnasTabla.map((col) => (
                            <th key={col.id} className={`px-3 py-2.5 font-semibold ${col.thClass || ''}`}>
                              {col.titulo}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-tinta/6 tabular-nums">
                        {filasPagina.map((r) => (
                          <tr key={claveFila(r)} className="transition-colors hover:bg-fondo/70">
                            {columnasTabla.map((col) => (
                              <td key={col.id} className={`px-3 py-2 ${col.tdClass || ''}`}>
                                {col.render(r)}
                              </td>
                            ))}
                          </tr>
                        ))}
                        {filasPagina.length === 0 && (
                          <tr>
                            <td colSpan={columnasTabla.length} className="px-3.5 py-8 text-center text-xs text-niebla">
                              Sin coincidencias para la búsqueda actual.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-niebla">
                    <span>
                      {filtrados.length === 0
                        ? '0 de 0 registros'
                        : `Mostrando ${inicio + 1}–${Math.min(inicio + POR_PAGINA, filtrados.length)} de ${filtrados.length}`}
                    </span>
                    {totalPaginas > 1 && (
                      <nav aria-label={`Paginación de ${titulo}`} className="flex flex-wrap items-center gap-1">
                        <button
                          type="button"
                          disabled={paginaActual === 1}
                          onClick={() => setPagina((p) => Math.max(1, p - 1))}
                          className="cursor-pointer rounded-full border border-tinta/10 bg-fondo px-3 py-1 text-[11px] font-semibold text-tinta transition-colors hover:bg-acento/20 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Anterior
                        </button>
                        {indices.map((item, idx) =>
                          item === '...' ? (
                            <span key={`sep-${idx}`} className="px-1.5 text-[11px] text-niebla">
                              …
                            </span>
                          ) : (
                            <button
                              key={item}
                              type="button"
                              onClick={() => setPagina(item)}
                              aria-current={item === paginaActual ? 'page' : undefined}
                              className={`min-w-7 cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-semibold tabular-nums transition-colors ${
                                item === paginaActual
                                  ? 'bg-tinta text-white'
                                  : 'border border-tinta/10 bg-fondo text-tinta hover:bg-acento/20'
                              }`}
                            >
                              {item}
                            </button>
                          ),
                        )}
                        <button
                          type="button"
                          disabled={paginaActual === totalPaginas}
                          onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
                          className="cursor-pointer rounded-full border border-tinta/10 bg-fondo px-3 py-1 text-[11px] font-semibold text-tinta transition-colors hover:bg-acento/20 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Siguiente
                        </button>
                      </nav>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.article>
  )
}

const POR_PAGINA = 25

function SeccionEntregables() {
  const [datos1, setDatos1] = useState(null)
  const [error1, setError1] = useState('')
  const [datos2, setDatos2] = useState(null)
  const [error2, setError2] = useState('')

  useEffect(() => {
    obtenerEntregable().then(setDatos1).catch((e) => setError1(e.message))
    obtenerEntregableCuotas().then(setDatos2).catch((e) => setError2(e.message))
  }, [])

  const colNivel = {
    id: 'nivel',
    titulo: 'Nivel',
    render: (r) => (
      <span className="inline-flex items-center gap-1.5 text-niebla">
        <span className="size-2 rounded-full" style={{ background: NIVELES[r.nivel_riesgo] }} />
        {r.nivel_riesgo}
      </span>
    ),
  }

  const colCupo = {
    id: 'cupo',
    titulo: 'Cupo 20 %',
    render: (r) => (
      <span
        className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
          r.en_cupo_20 === 'Top 20 %' ? 'bg-acento/25 text-tinta' : 'bg-gris-claro text-niebla'
        }`}
      >
        {r.en_cupo_20 || '—'}
      </span>
    ),
  }

  const e1 = datos1?.estadisticas
  const e2 = datos2?.estadisticas

  return (
    <section id="resultados-entregable" className="relative scroll-mt-32 overflow-hidden py-14 lg:py-20">
      <LucesAmbientales variante="clara" />
      <div className="relative mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-14">
        <div className="mb-10 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-marca/15 bg-marca-suave px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-marca">
              <Layers className="size-3.5" /> Entregables productivos
            </span>
            <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight text-tinta sm:text-4xl">
              {PAGINA_RESULTADOS.secciones.entregables.titulo}
            </h2>
            <p className="mt-2 text-base text-niebla">
              {PAGINA_RESULTADOS.secciones.entregables.texto}
            </p>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-tinta/10 bg-white/80 px-4 py-3 text-xs text-niebla backdrop-blur-md">
            <CheckCircle2 className="size-4 shrink-0 text-[#067647]" />
            <span>Listos para carga directa en gestión de cobranza y prevención temprana.</span>
          </div>
        </div>

        <div className="grid gap-7 xl:grid-cols-12">
          <div className="xl:col-span-6">
            <PanelEntregable
              acentoSuperior="bg-gradient-to-r from-[#070F3F] via-[#2F5BD3] to-[#85C8FF]"
              etiqueta="Evaluación por contrato"
              titulo={PAGINA_RESULTADOS.entregables.uno.titulo}
              descripcion={PAGINA_RESULTADOS.entregables.uno.descripcion}
              nota={PAGINA_RESULTADOS.entregables.uno.nota}
              datos={datos1}
              error={error1}
              urlDescarga="/api/entregable/csv"
              nombreArchivoFallback={`entregable_millennium_${datos1?.fecha_corte || '2026-11-01'}.csv`}
              csvFallback={csvDesdeRegistros}
              textoBoton="Descargar reporte 1"
              buscarPlaceholder={PAGINA_RESULTADOS.entregables.uno.buscarPlaceholder}
              filtrarRegistro={(r, q) => r.codigo_cliente.toLowerCase().includes(q)}
              claveFila={(r) => r.codigo_cliente}
              kpis={
                e1
                  ? [
                      ['Contratos', e1.total_clientes.toLocaleString('es-PE')],
                      ['Riesgo promedio', pct(e1.probabilidad_media * 100)],
                      ['Riesgo mediano', pct(e1.probabilidad_mediana * 100)],
                      ['Riesgo alto · Top 10 %', pct(e1.probabilidad_p90 * 100)],
                    ]
                  : []
              }
              columnasTabla={[
                { id: 'cliente', titulo: 'Cliente', thClass: 'text-tinta', tdClass: 'font-semibold text-tinta', render: (r) => r.codigo_cliente },
                { id: 'corte', titulo: 'Corte', thClass: 'text-tinta', tdClass: 'text-tinta/80', render: (r) => r.fecha_corte },
                { id: 'prob', titulo: 'Probabilidad', thClass: 'text-right text-tinta', tdClass: 'text-right font-bold text-[#0B1FA0]', render: (r) => Number(r.probabilidad).toFixed(4) },
                colNivel,
                colCupo,
              ]}
            />
          </div>

          <div className="xl:col-span-6">
            <PanelEntregable
              acentoSuperior="bg-gradient-to-r from-[#F6B51E] via-[#D9480F] to-[#0B1FA0]"
              etiqueta="Evaluación por cuota"
              titulo={PAGINA_RESULTADOS.entregables.dos.titulo}
              descripcion={PAGINA_RESULTADOS.entregables.dos.descripcion}
              nota={PAGINA_RESULTADOS.entregables.dos.nota}
              datos={datos2}
              error={error2}
              urlDescarga="/api/entregable-cuotas/csv"
              nombreArchivoFallback="predicciones_cuota.csv"
              csvFallback={csvDesdeRegistrosCuotas}
              textoBoton="Descargar reporte 2"
              buscarPlaceholder={PAGINA_RESULTADOS.entregables.dos.buscarPlaceholder}
              filtrarRegistro={(r, q) => r.codigo_cliente.toLowerCase().includes(q) || String(r.n_cuota).includes(q)}
              claveFila={(r) => `${r.codigo_cliente}-${r.n_cuota}`}
              kpis={
                e2
                  ? [
                      ['Cuotas', e2.total_cuotas.toLocaleString('es-PE')],
                      ['Clientes al día', e2.clientes_unicos.toLocaleString('es-PE')],
                      ['Riesgo promedio', pct(e2.probabilidad_media * 100)],
                      ['Umbral Top 20 %', pct(e2.umbral_top20 * 100)],
                    ]
                  : []
              }
              columnasTabla={[
                { id: 'cliente', titulo: 'Cliente', thClass: 'text-tinta', tdClass: 'font-semibold text-tinta', render: (r) => r.codigo_cliente },
                { id: 'cuota', titulo: 'Cuota', thClass: 'text-center text-tinta', tdClass: 'text-center font-medium text-tinta/80', render: (r) => r.n_cuota },
                { id: 'fecha', titulo: 'Vencimiento', thClass: 'text-tinta', tdClass: 'text-tinta/80', render: (r) => r.fecha_esperada },
                { id: 'prob', titulo: 'Probabilidad', thClass: 'text-right text-tinta', tdClass: 'text-right font-bold text-[#0B1FA0]', render: (r) => Number(r.probabilidad).toFixed(4) },
                colNivel,
                colCupo,
              ]}
            />
          </div>
        </div>
      </div>
    </section>
  )
}

// ============================================================================
// 4. IMPACTO EN LA OPERACIÓN (Banda ejecutiva oscura + filtros + barras animadas)
// ============================================================================
const CATEGORIAS_IMPACTO = [
  { id: 'todos', etiqueta: 'Todos · 10', indices: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] },
  { id: 'captura', etiqueta: 'Captura y precisión', indices: [0, 1, 7] },
  { id: 'eficiencia', etiqueta: 'Eficiencia del equipo', indices: [2, 3, 8] },
  { id: 'aldia', etiqueta: 'Clientes al día', indices: [4, 5, 6] },
  { id: 'flujo', etiqueta: 'Flujo de caja', indices: [9] },
]

function SeccionImpacto() {
  const [filtro, setFiltro] = useState('todos')
  const indicesActivos = CATEGORIAS_IMPACTO.find((c) => c.id === filtro)?.indices || []
  const itemsVisibles = IMPACTO.map((it, idx) => ({ ...it, idx })).filter((it) => indicesActivos.includes(it.idx))

  return (
    <section id="resultados-impacto" className="banda relative scroll-mt-32 overflow-hidden py-16 text-white lg:py-24">
      <LucesAmbientales variante="oscura" />

      <div className="relative mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-14">
        {/* Cabecera + Período de evaluación operativa */}
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#F6B51E]">
              <Target className="size-3.5" /> Impacto comprobado en cartera
            </span>
            <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight text-white sm:text-4xl">
              {PAGINA_RESULTADOS.secciones.impacto.titulo}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-white/75 sm:text-base">
              Comparativa directa frente a la gestión tradicional basada únicamente en el historial de pagos.
            </p>
          </div>

          <div className="flex flex-col gap-3 rounded-2xl border border-white/12 bg-white/[0.06] p-4 backdrop-blur-md sm:flex-row sm:items-center">
            <div className="flex items-center gap-2 text-xs">
              <div className="rounded-xl bg-white/10 px-3.5 py-2">
                <p className="font-bold text-white">Base histórica analizada</p>
                <p className="mt-0.5 text-[11px] text-white/65">Hasta el 11 de octubre</p>
              </div>
              <ArrowRight className="size-4 shrink-0 text-[#F6B51E]" />
              <div className="rounded-xl border border-[#F6B51E]/40 bg-[#F6B51E]/18 px-3.5 py-2">
                <p className="font-bold text-[#FDE68A]">Período evaluado en operación</p>
                <p className="mt-0.5 text-[11px] text-white/80">Del 12 al 25 de octubre</p>
              </div>
            </div>
            <dl className="flex flex-wrap gap-2 text-xs">
              {[
                ['994', 'cuotas evaluadas'],
                ['232', 'atrasos detectados'],
                ['Anticipación', 'previa al vencimiento'],
              ].map(([dato, desc]) => (
                <div key={dato} className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/8 px-3 py-1">
                  <dt className="font-bold tabular-nums text-white">{dato}</dt>
                  <dd className="text-white/70">{desc}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        {/* Filtros interactivos por lente de negocio */}
        <div className="mt-8 flex flex-wrap items-center gap-2 border-b border-white/12 pb-6">
          {CATEGORIAS_IMPACTO.map((cat) => {
            const activo = filtro === cat.id
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setFiltro(cat.id)}
                className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                  activo
                    ? 'bg-white text-[#070F3F] shadow-md'
                    : 'border border-white/15 bg-white/6 text-white/80 hover:bg-white/14 hover:text-white'
                }`}
              >
                {cat.etiqueta}
              </button>
            )
          })}
        </div>

        {/* Grid asimétrico de métricas animadas */}
        <motion.ul layout className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {itemsVisibles.map((it, i) => {
              const esDestacado = filtro === 'todos' && (it.idx === 0 || it.idx === 5)
              return (
                <motion.li
                  layout
                  key={it.titulo}
                  initial={{ opacity: 0, y: 26, scale: 0.96 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: false, amount: 0.15 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.42, delay: Math.min(i * 0.04, 0.18), ease: EASE_OUT }}
                  className={`group flex flex-col justify-between rounded-3xl border border-white/12 bg-white/[0.06] p-6 backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-white/25 hover:bg-white/[0.09] ${
                    esDestacado ? 'xl:col-span-2 border-[#F6B51E]/35 bg-gradient-to-br from-[#F6B51E]/14 via-white/[0.07] to-[#2F5BD3]/20' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-display text-4xl font-extrabold tabular-nums text-white sm:text-5xl">
                        {it.cifra}
                      </p>
                      <span className="shrink-0 rounded-full border border-[#6CE9A6]/30 bg-[#067647]/35 px-3 py-1 text-xs font-bold text-[#6CE9A6]">
                        {it.delta}
                      </span>
                    </div>
                    <h3 className="mt-3 font-display text-lg font-bold leading-snug text-white">
                      {it.titulo}
                    </h3>
                  </div>

                  {/* Comparativa animada Compa vs Línea base */}
                  <div className="mt-5 space-y-3 rounded-2xl border border-white/10 bg-[#050B2E]/55 p-4 text-xs">
                    <div>
                      <div className="flex justify-between gap-2">
                        <span className="font-semibold text-white">{it.compa.etiqueta || 'Compa · IA + GPS'}</span>
                        <span className="font-bold tabular-nums text-[#FDE68A]">{it.compa.texto}</span>
                      </div>
                      <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-white/10">
                        <motion.div
                          initial={{ scaleX: 0 }}
                          whileInView={{ scaleX: 1 }}
                          viewport={{ once: false, amount: 0.2 }}
                          transition={{ duration: 0.85, ease: EASE_OUT }}
                          className="h-full origin-left rounded-full bg-gradient-to-r from-[#F6B51E] via-[#FDE047] to-[#85C8FF]"
                          style={{ width: `${Math.min(100, it.compa.valor)}%` }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between gap-2 text-white/65">
                        <span>{it.base.etiqueta}</span>
                        <span className="tabular-nums font-medium">{it.base.texto}</span>
                      </div>
                      <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-white/10">
                        <motion.div
                          initial={{ scaleX: 0 }}
                          whileInView={{ scaleX: 1 }}
                          viewport={{ once: false, amount: 0.2 }}
                          transition={{ duration: 0.85, delay: 0.1, ease: EASE_OUT }}
                          className="h-full origin-left rounded-full bg-white/35"
                          style={{ width: `${Math.min(100, it.base.valor)}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <p className="mt-4 text-sm leading-relaxed text-white/75">{it.cierre}</p>
                </motion.li>
              )
            })}
          </AnimatePresence>
        </motion.ul>
      </div>
    </section>
  )
}

// ============================================================================
// 5. GRÁFICAS DINÁMICAS E INTERACTIVAS PARA HALLAZGOS DEL NEGOCIO
// ============================================================================
function GraficaLollipop({ serie }) {
  const [activo, setActivo] = useState(null)
  const colores = { positivo: POSITIVO, neutro: REFERENCIA, riesgo: RIESGO, critico: CRITICO }

  return (
    <div className="flex h-full flex-col justify-between gap-5 rounded-3xl border border-tinta/8 bg-gradient-to-br from-fondo/90 to-white p-6">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-wider text-niebla">Mora en la cuota siguiente</p>
        <span className="rounded-full bg-[#ECFDF3] px-2.5 py-0.5 text-[11px] font-bold text-[#067647]">
          3% vs 79%
        </span>
      </div>
      <div className="flex flex-1 flex-col justify-center gap-6">
        {serie.map((s, idx) => {
          const col = colores[s.tono]
          const isHover = activo === s.etiqueta
          return (
            <div
              key={s.etiqueta}
              onMouseEnter={() => setActivo(s.etiqueta)}
              onMouseLeave={() => setActivo(null)}
              className="cursor-pointer space-y-2 transition-opacity"
              style={{ opacity: activo && !isHover ? 0.55 : 1 }}
            >
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="font-semibold text-tinta">{s.etiqueta}</span>
                <b className="font-display text-xl font-extrabold tabular-nums" style={{ color: col }}>
                  {pct(s.valor, 0)}
                </b>
              </div>
              <div className="relative flex h-6 items-center">
                <div className="h-1.5 w-full rounded-full bg-tinta/8" />
                <motion.div
                  initial={{ scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: false, amount: 0.2 }}
                  transition={{ duration: 0.75, delay: idx * 0.12, ease: EASE_OUT }}
                  className="absolute left-0 h-2 origin-left rounded-full"
                  style={{ width: `${s.valor}%`, background: col }}
                />
                <motion.span
                  initial={{ scale: 0 }}
                  whileInView={{ scale: isHover ? 1.25 : 1 }}
                  viewport={{ once: false, amount: 0.2 }}
                  transition={{ duration: 0.45, delay: 0.25 + idx * 0.12, ease: EASE_OUT }}
                  className="absolute size-5 -translate-x-1/2 rounded-full border-[3px] border-white shadow-md"
                  style={{ left: `${Math.max(2, s.valor)}%`, background: col }}
                />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function GraficaCurvaEscalera({ serie }) {
  const [puntoHover, setPuntoHover] = useState(2)
  const w = 440
  const h = 230
  const padX = 46
  const padY = 34
  const maxV = 85
  const pts = serie.map((s, i) => {
    const x = padX + (i * (w - padX * 2)) / (serie.length - 1)
    const y = h - padY - (s.valor / maxV) * (h - padY * 2)
    return { ...s, x, y }
  })
  const dLine = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
  const dArea = `${dLine} L ${pts[pts.length - 1].x} ${h - padY} L ${pts[0].x} ${h - padY} Z`

  return (
    <div className="flex h-full flex-col justify-between rounded-3xl border border-tinta/8 bg-gradient-to-br from-fondo/90 to-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-wider text-niebla">Escalamiento según atraso actual</p>
        <span className="rounded-full bg-[#FFF1EB] px-2.5 py-0.5 text-[11px] font-bold text-[#C43B0A]">
          {pts[puntoHover].etiqueta}: {pct(pts[puntoHover].valor, 0)} mora
        </span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="mt-3 h-full w-full flex-1" role="img" aria-label="Curva de escalamiento por tramo de atraso">
        <defs>
          <linearGradient id="gradQuiebrePro" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={RIESGO} stopOpacity="0.32" />
            <stop offset="100%" stopColor={RIESGO} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {[25, 50, 75].map((ref) => {
          const yr = h - padY - (ref / maxV) * (h - padY * 2)
          return <line key={ref} x1={padX} y1={yr} x2={w - padX} y2={yr} stroke="#CBD5E1" strokeDasharray="4 4" strokeWidth="1" />
        })}
        {/* Zona de quiebre destacada */}
        <rect x={pts[2].x - 22} y={padY - 10} width={pts[3].x - pts[2].x + 44} height={h - padY * 2 + 10} rx="12" fill="rgba(217,72,15,0.06)" />
        <line x1={padX} y1={h - padY} x2={w - padX} y2={h - padY} stroke="#94A3B8" strokeWidth="1.5" />
        <motion.path
          d={dArea}
          fill="url(#gradQuiebrePro)"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: false, amount: 0.2 }}
          transition={{ duration: 0.9 }}
        />
        <motion.path
          d={dLine}
          fill="none"
          stroke={RIESGO}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: false, amount: 0.2 }}
          transition={{ duration: 1.05, ease: EASE_OUT }}
        />
        {pts.map((p, i) => {
          const activo = puntoHover === i
          return (
            <g
              key={p.etiqueta}
              className="cursor-pointer"
              onMouseEnter={() => setPuntoHover(i)}
            >
              {activo && (
                <circle cx={p.x} cy={p.y} r="14" fill={i >= 2 ? RIESGO : REFERENCIA} fillOpacity="0.16" />
              )}
              <circle
                cx={p.x}
                cy={p.y}
                r={activo ? 8 : 5.5}
                fill={i >= 2 ? RIESGO : REFERENCIA}
                stroke="#FFFFFF"
                strokeWidth="2.5"
              />
              <text x={p.x} y={p.y - 14} textAnchor="middle" className="fill-tinta text-[13px] font-extrabold">
                {pct(p.valor, 0)}
              </text>
              <text x={p.x} y={h - 6} textAnchor="middle" className="fill-niebla text-[11px] font-semibold">
                {p.etiqueta}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

function GraficaDonutVispera({ item }) {
  const r = 68
  const c = 2 * Math.PI * r
  const seg = (item.recuperaPct / 100) * c
  const noRecuperaPct = 100 - item.recuperaPct

  return (
    <div className="flex h-full flex-col justify-between gap-5 rounded-3xl border border-tinta/8 bg-gradient-to-br from-fondo/90 to-white p-6">
      <div className="flex flex-col items-center gap-6 sm:flex-row">
        <div className="flex shrink-0 flex-col items-center">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-niebla">1. Reacción tras caída</p>
          <div className="relative flex items-center justify-center">
            <svg viewBox="0 0 180 180" className="size-44 -rotate-90 sm:size-48" role="img" aria-label="Proporción que recupera en víspera">
              <circle cx="90" cy="90" r={r} fill="none" stroke="#E2E8F0" strokeWidth="18" />
              <motion.circle
                cx="90"
                cy="90"
                r={r}
                fill="none"
                stroke={REFERENCIA}
                strokeWidth="18"
                strokeDasharray={`${seg} ${c - seg}`}
                strokeLinecap="round"
                initial={{ strokeDashoffset: c }}
                whileInView={{ strokeDashoffset: 0 }}
                viewport={{ once: false, amount: 0.2 }}
                transition={{ duration: 1.1, ease: EASE_OUT }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-display text-4xl font-extrabold tabular-nums text-tinta">
                <NumeroAnimado valor={item.recuperaPct} sufijo="%" />
              </span>
              <span className="mt-0.5 text-xs font-medium text-niebla">sí recupera</span>
            </div>
          </div>
          <div className="mt-2.5 flex items-center gap-3 text-[11px] font-semibold text-niebla">
            <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-[#2F5BD3]" />{item.recuperaPct}% recupera</span>
            <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-slate-300" />{noRecuperaPct}% no</span>
          </div>
        </div>

        <div className="flex w-full flex-1 flex-col justify-center gap-3 text-xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-niebla">2. Tasa de mora resultante</p>
          <div className="rounded-2xl border border-tinta/8 bg-white p-4 shadow-xs transition-transform hover:-translate-y-0.5">
            <p className="font-medium text-niebla">Del {item.recuperaPct}% que sí recupera</p>
            <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-marca">
              {pct(item.moraRecupera, 0)} <span className="text-xs font-semibold text-niebla">cae en mora</span>
            </p>
          </div>
          <div className="rounded-2xl border border-[#D9480F]/20 bg-[#FFF1EB]/80 p-4 transition-transform hover:-translate-y-0.5">
            <p className="font-medium text-niebla">Del {noRecuperaPct}% que no recupera</p>
            <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[#C43B0A]">
              {pct(item.moraNoRecupera, 0)} <span className="text-xs font-semibold text-niebla">cae en mora</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

function GraficaPendienteCascada({ item }) {
  const w = 400
  const h = 165
  const x1 = 60
  const x2 = 250
  const yBase = 122
  const yEstable = 96
  const yCaida = 26
  const dWedge = `M ${x1} ${yBase} L ${x2} ${yCaida} L ${x2} ${yEstable} Z`

  return (
    <div className="flex h-full flex-col justify-between gap-4 rounded-3xl border border-tinta/8 bg-gradient-to-br from-fondo/90 to-white p-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-niebla">Aumento de riesgo hacia la segunda cuota</p>
        <svg viewBox={`0 0 ${w} ${h}`} className="mt-2 w-full" role="img" aria-label="Divergencia de riesgo entre semana 1 y semana 2">
          <defs>
            <linearGradient id="gradCascadaPro" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={RIESGO} stopOpacity="0.06" />
              <stop offset="100%" stopColor={RIESGO} stopOpacity="0.26" />
            </linearGradient>
          </defs>
          <line x1={x1} y1={yBase} x2={x2} y2={yBase} stroke="#CBD5E1" strokeDasharray="4 4" strokeWidth="1" />
          <motion.path
            d={dWedge}
            fill="url(#gradCascadaPro)"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: false, amount: 0.2 }}
            transition={{ duration: 0.9 }}
          />
          <motion.line
            x1={x1}
            y1={yBase}
            x2={x2}
            y2={yCaida}
            stroke={RIESGO}
            strokeWidth="4"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: false, amount: 0.2 }}
            transition={{ duration: 0.9, ease: EASE_OUT }}
          />
          <motion.line
            x1={x1}
            y1={yBase}
            x2={x2}
            y2={yEstable}
            stroke={REFERENCIA}
            strokeWidth="3.5"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: false, amount: 0.2 }}
            transition={{ duration: 0.9, delay: 0.1, ease: EASE_OUT }}
          />
          <circle cx={x1} cy={yBase} r="6" fill="#070F3F" />
          <circle cx={x2} cy={yCaida} r="7.5" fill={RIESGO} stroke="#FFFFFF" strokeWidth="2.5" />
          <circle cx={x2} cy={yEstable} r="6.5" fill={REFERENCIA} stroke="#FFFFFF" strokeWidth="2.5" />
          <text x={x1} y={yBase + 22} textAnchor="middle" className="fill-niebla text-[11px] font-semibold">Semana 1</text>
          <text x={x2} y={yBase + 22} textAnchor="middle" className="fill-niebla text-[11px] font-semibold">Semana 2</text>
          <text x={x2 + 14} y={yCaida + 5} className="fill-[#C43B0A] text-[15px] font-extrabold">+{item.caidaDelta.toFixed(1)}%</text>
          <text x={x2 + 14} y={yEstable + 5} className="fill-marca text-[13px] font-bold">+{item.estableDelta.toFixed(1)}%</text>
        </svg>
      </div>
      <div className="grid grid-cols-2 gap-3 text-xs">
        <div className="rounded-2xl border border-[#D9480F]/20 bg-[#FFF1EB]/80 px-4 py-3">
          <span className="block text-niebla">Con caída de actividad</span>
          <b className="font-display text-lg font-extrabold tabular-nums text-[#C43B0A]">
            +{item.caidaDelta.toFixed(1)}% <span className="text-[11px] font-semibold">en cuota 2</span>
          </b>
        </div>
        <div className="rounded-2xl border border-tinta/8 bg-white px-4 py-3">
          <span className="block text-niebla">Con ritmo estable</span>
          <b className="font-display text-lg font-extrabold tabular-nums text-marca">
            +{item.estableDelta.toFixed(1)}% <span className="text-[11px] font-semibold">en cuota 2</span>
          </b>
        </div>
      </div>
    </div>
  )
}

function GraficaBrechaDumbbell({ riesgo, referencia, factor }) {
  const techo = Math.max(riesgo.tasa * 1.15, 35)
  const hRef = Math.max(12, Math.min(100, (referencia.tasa / techo) * 100))
  const hRie = Math.max(12, Math.min(100, (riesgo.tasa / techo) * 100))

  return (
    <div className="flex h-full flex-col justify-between gap-4 rounded-3xl border border-tinta/8 bg-gradient-to-br from-fondo/90 to-white p-6">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-wider text-niebla">Atraso observado ≥ 7 días</p>
        <span className="rounded-full bg-[#FFF1EB] px-2.5 py-0.5 text-[11px] font-bold text-[#C43B0A]">{factor}</span>
      </div>
      <div className="flex flex-1 flex-col justify-end pt-4 pb-2">
        <div className="grid grid-cols-2 items-end gap-8 border-b border-tinta/12 pb-3">
          <div className="flex flex-col items-center">
            <span className="mb-2 font-display text-2xl font-extrabold tabular-nums text-marca">{pct(referencia.tasa)}</span>
            <div className="flex h-40 w-24 items-end justify-center sm:w-28">
              <motion.div
                initial={{ scaleY: 0 }}
                whileInView={{ scaleY: 1 }}
                viewport={{ once: false, amount: 0.2 }}
                transition={{ duration: 0.75, ease: EASE_OUT }}
                className="w-full origin-bottom rounded-t-2xl bg-gradient-to-t from-[#2F5BD3] to-[#6088F5] shadow-sm"
                style={{ height: `${hRef}%` }}
              />
            </div>
          </div>
          <div className="flex flex-col items-center">
            <span className="mb-2 font-display text-2xl font-extrabold tabular-nums text-[#C43B0A]">{pct(riesgo.tasa)}</span>
            <div className="flex h-40 w-24 items-end justify-center sm:w-28">
              <motion.div
                initial={{ scaleY: 0 }}
                whileInView={{ scaleY: 1 }}
                viewport={{ once: false, amount: 0.2 }}
                transition={{ duration: 0.85, delay: 0.1, ease: EASE_OUT }}
                className="w-full origin-bottom rounded-t-2xl bg-gradient-to-t from-[#B42318] via-[#D9480F] to-[#F97316] shadow-sm"
                style={{ height: `${hRie}%` }}
              />
            </div>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 text-center text-xs">
        <div className="rounded-2xl border border-tinta/8 bg-white px-3 py-2.5">
          <span className="inline-flex items-center gap-1.5 font-semibold text-tinta">
            <span className="size-2.5 shrink-0 rounded-full bg-[#2F5BD3]" />
            {referencia.etiqueta}
          </span>
        </div>
        <div className="rounded-2xl border border-[#D9480F]/20 bg-[#FFF1EB]/80 px-3 py-2.5">
          <span className="inline-flex items-center gap-1.5 font-semibold text-tinta">
            <span className="size-2.5 shrink-0 rounded-full bg-[#D9480F]" />
            {riesgo.etiqueta}
          </span>
        </div>
      </div>
    </div>
  )
}

const GEOMETRIA_LIMA = {
  'Lima Norte': {
    d: 'M 102 18 L 195 14 L 222 66 L 204 128 L 154 148 L 116 142 L 106 96 L 86 58 Z',
    cx: 158,
    cy: 84,
    etiquetaCorta: 'Norte',
    distritos: 'Comas · Los Olivos · SMP · Puente Piedra',
  },
  'Callao y Oeste': {
    d: 'M 86 58 L 106 96 L 116 142 L 108 182 L 76 196 L 54 176 L 68 134 L 72 86 Z',
    cx: 88,
    cy: 138,
    etiquetaCorta: 'Callao',
    distritos: 'Callao · Ventanilla · Bellavista · San Miguel',
  },
  'Lima Centro': {
    d: 'M 116 142 L 154 148 L 166 176 L 156 210 L 122 216 L 104 198 L 108 182 Z',
    cx: 134,
    cy: 180,
    etiquetaCorta: 'Centro',
    distritos: 'Cercado · San Isidro · Miraflores · Lince',
  },
  'Lima Este': {
    d: 'M 154 148 L 204 128 L 266 118 L 284 166 L 242 212 L 184 214 L 156 210 L 166 176 Z',
    cx: 218,
    cy: 170,
    etiquetaCorta: 'Este',
    distritos: 'SJL · Ate · Santa Anita · La Molina',
  },
  'Lima Sur': {
    d: 'M 122 216 L 156 210 L 184 214 L 242 212 L 252 266 L 208 310 L 166 292 L 136 250 Z',
    cx: 188,
    cy: 256,
    etiquetaCorta: 'Sur',
    distritos: 'Surco · Chorrillos · SJM · VES · Lurín',
  },
}

function GraficaMapaLimaMacrozonas({ zonas }) {
  const [activa, setActiva] = useState(zonas[0]?.zona || 'Callao y Oeste')
  const zonaActual = zonas.find((z) => z.zona === activa) || zonas[0]
  const metaActual = GEOMETRIA_LIMA[zonaActual.zona]
  const esAltaActual = zonaActual.tasa >= 22

  return (
    <div className="flex h-full flex-col justify-between gap-4 rounded-3xl border border-tinta/8 bg-gradient-to-br from-fondo/90 to-white p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-niebla">
          <MapPin className="size-3.5 text-marca" /> Mapa de riesgo por macrozona
        </p>
        <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-tinta/75 shadow-2xs">
          Lima Metropolitana y Callao
        </span>
      </div>

      <div className="grid flex-1 items-center gap-5 sm:grid-cols-12">
        {/* Mapa SVG interactivo de Lima y Callao */}
        <div className="relative overflow-hidden rounded-2xl border border-tinta/8 bg-[#E9F1FB] p-2 sm:col-span-7">
          <svg
            viewBox="0 0 310 330"
            className="mx-auto h-64 w-full select-none sm:h-72"
            role="img"
            aria-label="Mapa interactivo de Lima Metropolitana y Callao dividido por macrozonas"
          >
            <defs>
              <linearGradient id="gradMarLima" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#DCE8F8" />
                <stop offset="100%" stopColor="#EEF4FC" />
              </linearGradient>
              <linearGradient id="gradZonaCritica" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#D9480F" />
                <stop offset="100%" stopColor="#B42318" />
              </linearGradient>
              <linearGradient id="gradZonaAlta" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#F97316" />
                <stop offset="100%" stopColor="#D9480F" />
              </linearGradient>
              <linearGradient id="gradZonaMod" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#4E78E8" />
                <stop offset="100%" stopColor="#2F5BD3" />
              </linearGradient>
              <linearGradient id="gradZonaBaja" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#85C8FF" />
                <stop offset="100%" stopColor="#3B66DC" />
              </linearGradient>
            </defs>

            {/* Fondo oceánico y retícula sutil */}
            <rect x="0" y="0" width="310" height="330" fill="url(#gradMarLima)" rx="14" />
            {[70, 140, 210, 280].map((y) => (
              <line key={`h-${y}`} x1="0" y1={y} x2="310" y2={y} stroke="#070F3F" strokeOpacity="0.04" strokeWidth="1" />
            ))}
            {[70, 150, 230].map((x) => (
              <line key={`v-${x}`} x1={x} y1="0" x2={x} y2="330" stroke="#070F3F" strokeOpacity="0.04" strokeWidth="1" />
            ))}
            <text x="18" y="290" className="fill-[#2F5BD3]/45 text-[9px] font-bold uppercase tracking-[0.22em]">
              Océano Pacífico
            </text>

            {/* Polígonos de las 5 macrozonas */}
            {zonas.map((z, idx) => {
              const geo = GEOMETRIA_LIMA[z.zona]
              if (!geo) return null
              const seleccionada = activa === z.zona
              const fillUrl =
                z.tasa >= 24.5
                  ? 'url(#gradZonaCritica)'
                  : z.tasa >= 22
                    ? 'url(#gradZonaAlta)'
                    : z.tasa >= 19
                      ? 'url(#gradZonaMod)'
                      : 'url(#gradZonaBaja)'

              return (
                <motion.g
                  key={z.zona}
                  className="cursor-pointer"
                  onMouseEnter={() => setActiva(z.zona)}
                  onClick={() => setActiva(z.zona)}
                  initial={{ opacity: 0, scale: 0.94 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: false, amount: 0.2 }}
                  transition={{ duration: 0.45, delay: idx * 0.06, ease: EASE_OUT }}
                  animate={{
                    scale: seleccionada ? 1.03 : 1,
                    opacity: activa && !seleccionada ? 0.68 : 1,
                  }}
                  style={{ transformOrigin: `${geo.cx}px ${geo.cy}px` }}
                >
                  <path
                    d={geo.d}
                    fill={fillUrl}
                    stroke={seleccionada ? '#F6B51E' : '#FFFFFF'}
                    strokeWidth={seleccionada ? 3 : 1.75}
                    strokeLinejoin="round"
                  />
                  <text
                    x={geo.cx}
                    y={geo.cy - 4}
                    textAnchor="middle"
                    className="pointer-events-none fill-white text-[10px] font-bold drop-shadow-xs"
                  >
                    {geo.etiquetaCorta}
                  </text>
                  <text
                    x={geo.cx}
                    y={geo.cy + 10}
                    textAnchor="middle"
                    className="pointer-events-none fill-white text-[11px] font-extrabold tabular-nums drop-shadow-xs"
                  >
                    {pct(z.tasa)}
                  </text>
                </motion.g>
              )
            })}
          </svg>
        </div>

        {/* Lista interactiva y ficha reactiva de la zona seleccionada */}
        <div className="flex flex-col justify-between gap-3 sm:col-span-5">
          <div className="space-y-1.5">
            {zonas.map((z) => {
              const seleccionada = activa === z.zona
              const esAlta = z.tasa >= 22
              return (
                <button
                  key={z.zona}
                  type="button"
                  onMouseEnter={() => setActiva(z.zona)}
                  onClick={() => setActiva(z.zona)}
                  className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-all ${
                    seleccionada
                      ? 'border-tinta/20 bg-white shadow-sm'
                      : 'border-transparent bg-white/50 hover:bg-white/85'
                  }`}
                >
                  <span className="flex items-center gap-2 font-semibold text-tinta">
                    <span
                      className="size-2.5 shrink-0 rounded-full"
                      style={{ background: esAlta ? RIESGO : REFERENCIA }}
                    />
                    {z.zona}
                  </span>
                  <b className={`font-display text-sm font-extrabold tabular-nums ${esAlta ? 'text-[#C43B0A]' : 'text-marca'}`}>
                    {pct(z.tasa)}
                  </b>
                </button>
              )
            })}
          </div>

          <motion.div
            key={zonaActual.zona}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: EASE_OUT }}
            className={`rounded-2xl border p-3.5 text-xs ${
              esAltaActual ? 'border-[#D9480F]/25 bg-[#FFF1EB]/85' : 'border-[#2F5BD3]/20 bg-[#F4F7FF]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-tinta">{zonaActual.zona}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  esAltaActual ? 'bg-[#D9480F]/15 text-[#C43B0A]' : 'bg-[#2F5BD3]/15 text-marca'
                }`}
              >
                {esAltaActual ? 'Foco prioritario' : 'Riesgo moderado'}
              </span>
            </div>
            {metaActual && (
              <p className="mt-1 text-[11px] leading-snug text-niebla">{metaActual.distritos}</p>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  )
}

function GraficaAlDiaPares({ items }) {
  return (
    <div className="flex h-full flex-col justify-between gap-4 rounded-3xl border border-tinta/8 bg-gradient-to-br from-fondo/90 to-white p-6">
      <p className="text-xs font-bold uppercase tracking-wider text-niebla">Primer atraso ≥ 7 días en clientes al día</p>
      <div className="flex flex-1 flex-col justify-center gap-3.5">
        {items.map((a, idx) => (
          <motion.div
            key={a.titulo}
            initial={{ opacity: 0, x: -12 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: false, amount: 0.2 }}
            transition={{ duration: 0.45, delay: idx * 0.1, ease: EASE_OUT }}
            className="rounded-2xl border border-tinta/8 bg-white p-4 shadow-xs transition-all hover:border-marca/25"
          >
            <p className="text-sm font-bold text-tinta">{a.titulo}</p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs">
              <span className="flex items-center gap-2 text-niebla">
                <span className="size-2.5 rounded-full bg-[#2F5BD3]" />
                {a.etiquetaRef}: <b className="font-display text-base font-extrabold tabular-nums text-marca">{pct(a.referencia)}</b>
              </span>
              <ArrowRight className="size-4 text-niebla" />
              <span className="flex items-center gap-2 text-niebla">
                <span className="size-2.5 rounded-full bg-[#D9480F]" />
                {a.etiquetaRiesgo}: <b className="font-display text-base font-extrabold tabular-nums text-[#C43B0A]">{pct(a.riesgo)}</b>
              </span>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  )
}

const TEMAS_CAPITULO = [
  {
    banda: 'bg-gradient-to-br from-[#FDEFC8]/70 via-[#FFF9EC] to-[#F5F7FA]',
    acentoBorde: 'border-[#F6B51E]',
    etiquetaColor: 'text-[#B54708]',
    oscuro: false,
    tarjeta: 'border-[#F6B51E]/30 bg-white/88 shadow-[0_24px_60px_-38px_rgba(181,71,8,0.22)]',
    accion: 'border-[#F6B51E]/35 bg-gradient-to-br from-[#FDEFC8]/55 to-white',
    accionTitulo: 'text-[#B54708]',
  },
  {
    banda: 'banda text-white',
    acentoBorde: 'border-[#F6B51E]',
    etiquetaColor: 'text-[#FDE68A]',
    oscuro: true,
    tarjeta: 'border-white/15 bg-white/[0.07] shadow-[0_28px_70px_-38px_rgba(0,0,0,0.65)]',
    accion: 'border-[#F6B51E]/35 bg-[#F6B51E]/12',
    accionTitulo: 'text-[#FDE68A]',
  },
  {
    banda: 'bg-gradient-to-br from-[#FFF1EB]/75 via-[#F5F7FA] to-[#FDEFC8]/55',
    acentoBorde: 'border-[#D9480F]',
    etiquetaColor: 'text-[#C43B0A]',
    oscuro: false,
    tarjeta: 'border-[#D9480F]/20 bg-white/88 shadow-[0_24px_60px_-38px_rgba(217,72,15,0.2)]',
    accion: 'border-[#D9480F]/20 bg-gradient-to-br from-[#FFF1EB]/70 to-white',
    accionTitulo: 'text-[#C43B0A]',
  },
  {
    banda: 'bg-gradient-to-br from-[#FDEFC8]/80 via-[#FFF8E6] to-[#E7EEFF]/70',
    acentoBorde: 'border-[#070F3F]',
    etiquetaColor: 'text-tinta',
    oscuro: false,
    tarjeta: 'border-tinta/12 bg-white/90 shadow-[0_24px_60px_-38px_rgba(7,15,63,0.25)]',
    accion: 'border-[#F6B51E]/40 bg-gradient-to-br from-[#FDEFC8]/65 to-white',
    accionTitulo: 'text-[#9A3412]',
  },
]

function FilaHallazgoEditorial({ indice, dominio, factor, titulo, lectura, compa, grafica, tema, mvp, onProbarEnMvp }) {
  const graficaIzquierda = indice % 2 === 0
  const esOscuro = tema.oscuro
  return (
    <motion.li
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: false, amount: 0.15 }}
      transition={{ duration: 0.55, ease: EASE_OUT }}
      className={`grid items-stretch gap-6 rounded-[2rem] border p-5 backdrop-blur-xl sm:p-7 lg:grid-cols-12 lg:gap-8 lg:p-8 ${tema.tarjeta}`}
    >
      <div className={`min-w-0 lg:col-span-6 ${graficaIzquierda ? 'lg:order-1' : 'lg:order-2'}`}>
        {grafica}
      </div>

      <div className={`flex min-w-0 flex-col justify-center lg:col-span-6 ${graficaIzquierda ? 'lg:order-2' : 'lg:order-1'}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
              esOscuro ? 'bg-white/12 text-white/90' : 'bg-fondo text-tinta/80'
            }`}
          >
            <Activity className={`size-3.5 ${esOscuro ? 'text-[#F6B51E]' : 'text-marca'}`} />
            {dominio}
          </span>
          <span
            className={`rounded-full border px-3 py-1 text-xs font-extrabold tabular-nums ${
              esOscuro
                ? 'border-[#F6B51E]/40 bg-[#F6B51E]/18 text-[#FDE68A]'
                : 'border-[#D9480F]/20 bg-[#FFF1EB] text-[#C43B0A]'
            }`}
          >
            {factor}
          </span>
        </div>

        <h3 className={`mt-4 font-display text-2xl font-extrabold leading-snug sm:text-[1.65rem] ${esOscuro ? 'text-white' : 'text-tinta'}`}>
          {titulo}
        </h3>

        <div className={`mt-3 border-l-2 pl-4 ${esOscuro ? 'border-white/25' : 'border-tinta/15'}`}>
          <p className={`text-[11px] font-bold uppercase tracking-wider ${esOscuro ? 'text-white/60' : 'text-niebla'}`}>
            Diagnóstico de negocio
          </p>
          <p className={`mt-1 text-sm leading-relaxed ${esOscuro ? 'text-white/80' : 'text-niebla'}`}>{lectura}</p>
        </div>

        <div className={`mt-5 rounded-2xl border p-4 shadow-xs ${tema.accion}`}>
          <p className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider ${tema.accionTitulo}`}>
            <Sparkles className="size-3.5" />
            {PAGINA_RESULTADOS.secciones.hallazgos.etiquetaAccion}
          </p>
          <p className={`mt-1.5 text-sm font-semibold leading-relaxed ${esOscuro ? 'text-white' : 'text-tinta'}`}>{compa}</p>
          {mvp && onProbarEnMvp && (
            <button
              type="button"
              onClick={() => onProbarEnMvp(mvp)}
              className={`mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                esOscuro
                  ? 'bg-[#F6B51E] text-[#070F3F] hover:bg-[#FDE68A]'
                  : 'bg-tinta text-white hover:bg-marca'
              }`}
            >
              {mvp.boton || 'Probar en Compa'}
              <ArrowRight className="size-3.5" />
            </button>
          )}
        </div>
      </div>
    </motion.li>
  )
}

function renderGraficaNueva(item) {
  if (item.tipo === 'lollipop') return <GraficaLollipop serie={item.serie} />
  if (item.tipo === 'curva') return <GraficaCurvaEscalera serie={item.serie} />
  if (item.tipo === 'donut') return <GraficaDonutVispera item={item} />
  return <GraficaPendienteCascada item={item} />
}

function SeccionHallazgos({ onProbarEnMvp }) {
  const mapaNuevas = Object.fromEntries(NUEVAS_RELACIONES.map((x) => [x.id, x]))
  const mapaComp = Object.fromEntries(COMPARACIONES.map((x) => [x.id, x]))
  const [bloqueActivo, setBloqueActivo] = useState(BLOQUES_HALLAZGOS[0].id)

  return (
    <section id="resultados-hallazgos" className="scroll-mt-32 pt-16 lg:pt-20">
      <div className="mx-auto mb-10 max-w-[1440px] px-5 sm:px-8 lg:px-14">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F6B51E]/45 bg-[#FDEFC8] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#9A3412]">
              <Sparkles className="size-3.5" /> Inteligencia operativa
            </span>
            <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight text-tinta sm:text-4xl">
              {PAGINA_RESULTADOS.secciones.hallazgos.titulo}
            </h2>
            <p className="mt-2 text-base text-niebla">
              {PAGINA_RESULTADOS.secciones.hallazgos.subtitulo}
            </p>
          </div>

          {/* Selector rápido de capítulos */}
          <div className="flex flex-wrap gap-2">
            {BLOQUES_HALLAZGOS.map((b, i) => (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  setBloqueActivo(b.id)
                  document.getElementById(`bloque-${b.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }}
                className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  bloqueActivo === b.id
                    ? 'bg-[#F6B51E] text-[#070F3F] shadow-sm'
                    : 'border border-tinta/12 bg-white/80 text-tinta/80 hover:bg-[#FDEFC8]/60'
                }`}
              >
                0{i + 1} · {b.titulo.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div>
        {BLOQUES_HALLAZGOS.map((bloque, bIdx) => {
          const offset = BLOQUES_HALLAZGOS.slice(0, bIdx).reduce((acc, b) => acc + b.items.length, 0)
          const tema = TEMAS_CAPITULO[bIdx % TEMAS_CAPITULO.length]
          const luzVariante = tema.oscuro ? 'oscura' : bIdx === 2 ? 'coral' : 'ambar'
          return (
            <div key={bloque.id} id={`bloque-${bloque.id}`} className={`relative scroll-mt-32 overflow-hidden py-12 lg:py-16 ${tema.banda}`}>
              <LucesAmbientales variante={luzVariante} />
              <div className="relative mx-auto max-w-[1440px] space-y-7 px-5 sm:px-8 lg:px-14">
                <div className={`flex flex-col gap-2 border-l-4 pl-4 sm:flex-row sm:items-end sm:justify-between ${tema.acentoBorde}`}>
                  <div>
                    <span className={`text-[11px] font-bold uppercase tracking-widest ${tema.etiquetaColor}`}>
                      Capítulo 0{bIdx + 1}
                    </span>
                    <h3 className={`font-display text-2xl font-extrabold ${tema.oscuro ? 'text-white' : 'text-tinta'}`}>
                      {bloque.titulo}
                    </h3>
                    <p className={`mt-1 text-sm ${tema.oscuro ? 'text-white/75' : 'text-niebla'}`}>
                      {bloque.subtitulo}
                    </p>
                  </div>
                </div>

                <ul className="space-y-7">
                  {bloque.items.map((ref, idx) => {
                    const indiceGlobal = offset + idx
                    if (ref.kind === 'nueva') {
                      const item = mapaNuevas[ref.id]
                      return (
                        <FilaHallazgoEditorial
                          key={item.id}
                          indice={indiceGlobal}
                          tema={tema}
                          dominio={item.dominio}
                          factor={item.factor}
                          titulo={item.titulo}
                          lectura={item.lectura}
                          compa={item.compa}
                          grafica={renderGraficaNueva(item)}
                          mvp={item.mvp}
                          onProbarEnMvp={onProbarEnMvp}
                        />
                      )
                    }
                    if (ref.kind === 'comparacion') {
                      const c = mapaComp[ref.id]
                      return (
                        <FilaHallazgoEditorial
                          key={c.id}
                          indice={indiceGlobal}
                          tema={tema}
                          dominio={c.dominio}
                          factor={c.factor}
                          titulo={c.titulo}
                          lectura={c.lectura}
                          compa={c.compa}
                          grafica={<GraficaBrechaDumbbell riesgo={c.riesgo} referencia={c.referencia} factor={c.factor} />}
                          mvp={c.mvp}
                          onProbarEnMvp={onProbarEnMvp}
                        />
                      )
                    }
                    if (ref.kind === 'zonas') {
                      return (
                        <FilaHallazgoEditorial
                          key="zonas"
                          indice={indiceGlobal}
                          tema={tema}
                          dominio={PAGINA_RESULTADOS.secciones.hallazgos.zona.dominio}
                          factor={PAGINA_RESULTADOS.secciones.hallazgos.zona.factor}
                          titulo={PAGINA_RESULTADOS.secciones.hallazgos.zona.titulo}
                          lectura={CAMBIO_ZONA}
                          compa={PAGINA_RESULTADOS.secciones.hallazgos.zona.compa}
                          grafica={<GraficaMapaLimaMacrozonas zonas={ZONAS} />}
                          mvp={PAGINA_RESULTADOS.secciones.hallazgos.zona.mvp}
                          onProbarEnMvp={onProbarEnMvp}
                        />
                      )
                    }
                    return (
                      <FilaHallazgoEditorial
                        key="al-dia"
                        indice={indiceGlobal}
                        tema={tema}
                        dominio={PAGINA_RESULTADOS.secciones.hallazgos.alDia.dominio}
                        factor={PAGINA_RESULTADOS.secciones.hallazgos.alDia.factor}
                        titulo={PAGINA_RESULTADOS.secciones.hallazgos.alDia.titulo}
                        lectura={PAGINA_RESULTADOS.secciones.hallazgos.alDia.lectura}
                        compa={PAGINA_RESULTADOS.secciones.hallazgos.alDia.compa}
                        grafica={<GraficaAlDiaPares items={AL_DIA} />}
                        mvp={PAGINA_RESULTADOS.secciones.hallazgos.alDia.mvp}
                        onProbarEnMvp={onProbarEnMvp}
                      />
                    )
                  })}
                </ul>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

// ============================================================================
// CAPÍTULO 4 · MITOS Y VARIABLES DESCARTADAS
// ============================================================================
function SeccionDescartes() {
  const cfg = PAGINA_RESULTADOS.secciones.descartes
  return (
    <section id="resultados-descartes" className="scroll-mt-24 py-14 sm:py-18">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-tinta/10 bg-white px-3.5 py-1 text-xs font-semibold text-niebla">
            <span className="size-1.5 rounded-full bg-tinta/40" />
            {cfg.insignia}
          </span>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-tinta sm:text-4xl">
            {cfg.titulo}
          </h2>
          <p className="mt-2.5 text-base leading-relaxed text-niebla">{cfg.subtitulo}</p>
        </div>

        <ul className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {MITOS_Y_DESCARTES.map((item) => (
            <motion.li
              key={item.id}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, amount: 0.2 }}
              transition={{ duration: 0.45, ease: EASE_OUT }}
              className="flex flex-col justify-between rounded-3xl border border-tinta/10 bg-white p-6 shadow-[0_14px_38px_-28px_rgba(7,15,63,0.22)]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-fondo px-3 py-1 text-[11px] font-semibold text-niebla">
                    {item.etiqueta}
                  </span>
                  <span className="rounded-full bg-gris-claro px-2.5 py-0.5 text-[11px] font-bold text-tinta/70">
                    Descartada
                  </span>
                </div>
                <h3 className="mt-3 font-display text-lg font-bold leading-snug text-tinta">
                  {item.mito}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-niebla">{item.realidad}</p>
              </div>
              <p className="mt-4 rounded-2xl bg-fondo/80 px-3.5 py-2.5 text-xs font-semibold text-tinta/85">
                {item.decision}
              </p>
            </motion.li>
          ))}
        </ul>
      </div>
    </section>
  )
}

// ============================================================================
// COMPONENTE PRINCIPAL
// ============================================================================
export default function Resultados({ onProbarEnMvp }) {
  const [seccionActiva, setSeccionActiva] = useState('resultados-entregable')

  useEffect(() => {
    const ids = PAGINA_RESULTADOS.navegacion.map(([id]) => id)
    const observador = new IntersectionObserver(
      (entradas) => {
        const visible = entradas.find((e) => e.isIntersecting)
        if (visible) setSeccionActiva(visible.target.id)
      },
      { rootMargin: '-30% 0px -55% 0px' },
    )
    ids.forEach((id) => {
      const el = document.getElementById(id)
      if (el) observador.observe(el)
    })
    return () => observador.disconnect()
  }, [])

  function navegarASeccion(id) {
    setSeccionActiva(id)
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="w-full overflow-x-clip">
      <HeroEjecutivo seccionActiva={seccionActiva} onNavegar={navegarASeccion} onProbarEnMvp={onProbarEnMvp} />
      <BarraProgresoEjecutiva seccionActiva={seccionActiva} onNavegar={navegarASeccion} />
      <SeccionEntregables />
      <SeccionImpacto />
      <SeccionHallazgos onProbarEnMvp={onProbarEnMvp} />
      <SeccionDescartes />
    </div>
  )
}
