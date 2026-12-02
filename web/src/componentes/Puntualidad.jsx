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
  ArrowRight,
  Award,
  BarChart3,
  BellRing,
  Calculator,
  CheckCircle2,
  ExternalLink,
  Lightbulb,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  TrendingUp,
  UserCheck,
} from 'lucide-react'
import { FocoTutorial } from './comunes.jsx'
import {
  EVIDENCIA,
  LIZZO,
  PAGINA_LIZZO,
  SUPUESTOS,
  resumirClientesLizzo,
  soles,
} from '../programa.js'

const EASE_OUT = [0.22, 1, 0.36, 1]
const POR_PAGINA = 10

function irASeccion(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function formatearFecha(iso) {
  if (!iso) return '—'
  const d = new Date(`${iso}T12:00:00`)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('es-PE', { day: 'numeric', month: 'short' })
}

function NumeroAnimado({ valor, decimales = 0, sufijo = '', prefijo = '' }) {
  const ref = useRef(null)
  const enVista = useInView(ref, { once: true, margin: '-30px' })
  const [mostrar, setMostrar] = useState(0)

  useEffect(() => {
    if (!enVista) return undefined
    const ctrl = animate(0, Number(valor), {
      duration: 1.0,
      ease: EASE_OUT,
      onUpdate: (v) => setMostrar(v),
    })
    return () => ctrl.stop()
  }, [enVista, valor])

  const formateado =
    decimales > 0 ? mostrar.toFixed(decimales) : Math.round(mostrar).toLocaleString('es-PE')

  return (
    <span ref={ref} className="tabular-nums">
      {prefijo}
      {formateado}
      {sufijo}
    </span>
  )
}

function Control({ etiqueta, valor, texto, min, max, paso, onCambio }) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-2 text-sm">
        <span className="font-medium text-niebla">{etiqueta}</span>
        <b className="font-display text-base font-bold tabular-nums text-tinta">{texto}</b>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={paso}
        value={valor}
        onChange={(e) => onCambio(Number(e.target.value))}
        className="mt-2 w-full accent-[#0B1FA0]"
      />
    </label>
  )
}

function BarraProgresoLizzo({ seccionActiva, onNavegar }) {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 180, damping: 30, restDelta: 0.001 })

  return (
    <div className="sticky top-[74px] z-30 border-b border-tinta/10 bg-white/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-5 py-2.5 sm:px-8 lg:px-14">
        <div className="flex items-center gap-2 text-xs font-semibold text-tinta">
          <span className="size-2 rounded-full bg-[#F6B51E]" />
          <span>{PAGINA_LIZZO.hero.insignia} — Lizzo+ con Compa</span>
        </div>
        <nav className="flex flex-wrap items-center gap-1" aria-label="Navegación rápida de Lizzo+">
          {PAGINA_LIZZO.hero.navegacion.map(([id, texto]) => {
            const activa = seccionActiva === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => onNavegar(id)}
                className={`relative cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  activa ? 'text-white' : 'text-niebla hover:text-tinta'
                }`}
              >
                {activa && (
                  <motion.span
                    layoutId="lizzo-nav-activo"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-tinta"
                  />
                )}
                <span className="relative z-10">{texto}</span>
              </button>
            )
          })}
        </nav>
      </div>
      <motion.div
        aria-hidden
        className="h-[2.5px] w-full origin-left bg-gradient-to-r from-[#0B1FA0] via-[#85C8FF] to-[#F6B51E]"
        style={{ scaleX }}
      />
    </div>
  )
}

// ============================================================================
// 1. HERO LIZZO
// ============================================================================
export function HeroLizzo({ resumen, seccionActiva, onNavegar }) {
  const valoresKpi = {
    clientes: resumen.totalClientes,
    recordatorio: resumen.cuotasRecordatorio,
    enJuego: resumen.totalEnJuego,
  }

  return (
    <section className="banda relative w-full overflow-hidden text-white">
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <motion.div
          animate={{ x: [-40, 75, 10, -50, -40], y: [-15, 30, 60, 10, -15], scale: [1, 1.08, 0.96, 1.04, 1] }}
          transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-28 right-[8%] size-[420px] rounded-full bg-[#F6B51E]/16 blur-[125px]"
        />
        <motion.div
          animate={{ x: [45, -75, -10, 60, 45], y: [25, -20, -50, 15, 25], scale: [1.04, 0.96, 1.08, 0.98, 1.04] }}
          transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -bottom-32 left-[4%] size-[380px] rounded-full bg-[#85C8FF]/14 blur-[125px]"
        />
      </div>

      <div className="relative mx-auto max-w-[1440px] px-5 pt-10 pb-12 sm:px-8 lg:px-14 lg:pt-14 lg:pb-16">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: EASE_OUT }}
            className="lg:col-span-7"
          >
            <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-white/15 bg-white/10 py-1 pr-3.5 pl-1.5 text-xs font-semibold text-white/90 backdrop-blur-md">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F6B51E] px-2.5 py-0.5 text-[11px] font-bold text-[#070F3F]">
                <span className="size-1.5 rounded-full bg-[#070F3F]" />
                {PAGINA_LIZZO.hero.insignia}
              </span>
              <span>{PAGINA_LIZZO.hero.ventana}</span>
            </div>

            <h1
              id="titulo-puntualidad"
              className="mt-5 font-display text-4xl font-extrabold leading-[1.04] tracking-[-0.04em] text-white sm:text-5xl lg:text-[3.4rem]"
            >
              {PAGINA_LIZZO.hero.tituloInicio}
              <span className="resalte">{PAGINA_LIZZO.hero.tituloResalte}</span>
            </h1>

            <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg">
              {PAGINA_LIZZO.hero.bajada}
            </p>
          </motion.div>

          <motion.dl
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1, ease: EASE_OUT }}
            className="grid items-stretch gap-3 sm:grid-cols-3 lg:col-span-5"
          >
            {PAGINA_LIZZO.hero.kpis.map((kpi, idx) => (
              <motion.div
                key={kpi.id}
                whileHover={{ y: -4, scale: 1.02 }}
                transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                className={`flex flex-col justify-between rounded-2xl border px-4 py-4 backdrop-blur-md transition-shadow ${
                  idx === 2
                    ? 'border-[#F6B51E]/45 bg-[#F6B51E]/14 hover:shadow-[0_14px_30px_-14px_rgba(246,181,30,0.45)]'
                    : 'border-white/12 bg-white/[0.07] hover:border-white/30 hover:bg-white/[0.11]'
                }`}
              >
                <dt className={`text-[11px] font-semibold leading-snug ${idx === 2 ? 'text-[#FDE68A]' : 'text-white/75'}`}>
                  {kpi.etiqueta}
                </dt>
                <div className="mt-3">
                  <dd className="font-display text-3xl font-extrabold tabular-nums text-white">
                    <NumeroAnimado valor={valoresKpi[kpi.id] ?? 0} />
                  </dd>
                  <p className="mt-1 text-[11px] leading-snug text-white/65">{kpi.subtitulo}</p>
                </div>
              </motion.div>
            ))}
          </motion.dl>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/12 pt-5">
          <nav aria-label="Secciones de Lizzo+" className="flex flex-wrap gap-2">
            {PAGINA_LIZZO.hero.navegacion.map(([id, texto]) => {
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
          <p className="text-xs text-white/65">{PAGINA_LIZZO.hero.notaPie}</p>
        </div>
      </div>
    </section>
  )
}

// ============================================================================
// 2. NIVELES Y BENEFICIOS
// ============================================================================
export function NivelesBeneficios({ guiaMvp, onCerrarGuia }) {
  const estilosNivel = {
    Go: {
      borde: 'border-[#A96A32]/35',
      cabecera:
        'bg-[linear-gradient(135deg,#6E3E16_0%,#A96A32_30%,#DFA76E_50%,#9E5E28_72%,#5C3210_100%)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.45),inset_0_-1px_0_rgba(0,0,0,0.2)]',
      pildora: 'bg-white/22 text-white backdrop-blur-sm border border-white/25',
      icono: 'text-white/95',
    },
    Top: {
      borde: 'border-[#D99B06]/45',
      cabecera:
        'bg-[linear-gradient(135deg,#BA7E00_0%,#F6B51E_30%,#FEF08A_50%,#E5A108_72%,#9E6800_100%)] text-[#070F3F] shadow-[inset_0_1px_0_rgba(255,255,255,0.65),inset_0_-1px_0_rgba(0,0,0,0.12)]',
      pildora: 'bg-[#070F3F]/12 text-[#070F3F] border border-[#070F3F]/15',
      icono: 'text-[#070F3F]',
    },
    Vip: {
      borde: 'border-[#0284C7]/40',
      cabecera:
        'bg-[linear-gradient(135deg,#054B75_0%,#0284C7_30%,#7DD3FC_50%,#0369A1_72%,#064368_100%)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.55),inset_0_-1px_0_rgba(0,0,0,0.18)]',
      pildora: 'bg-white/22 text-white backdrop-blur-sm border border-white/25',
      icono: 'text-white/95',
    },
  }

  return (
    <section className="py-12 lg:py-16">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-14">
        <FocoTutorial
          id="lizzo-niveles"
          activo={guiaMvp?.ancla === 'lizzo-niveles'}
          texto={guiaMvp?.guia}
          onCerrar={onCerrarGuia}
          className="rounded-3xl p-2"
        >
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-marca/15 bg-marca-suave px-3 py-1 text-[11px] font-bold text-marca">
            <Award className="size-3.5" />
            {PAGINA_LIZZO.niveles.etiqueta}
          </span>
          <h2 className="mt-3 font-display text-3xl font-extrabold tracking-[-0.03em] text-tinta sm:text-4xl">
            {PAGINA_LIZZO.niveles.titulo}
          </h2>
          <p className="mt-2 text-base leading-relaxed text-niebla">
            {PAGINA_LIZZO.niveles.bajada}
          </p>
        </div>

        <div className="mt-8 grid items-stretch gap-5 md:grid-cols-3">
          {LIZZO.map((nivel, idx) => {
            const est = estilosNivel[nivel.nombre] ?? estilosNivel.Go
            return (
              <motion.article
                key={nivel.nombre}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                whileHover={{ y: -6, scale: 1.015 }}
                viewport={{ once: false, amount: 0.15 }}
                transition={{ duration: 0.4, delay: idx * 0.06, ease: EASE_OUT }}
                className={`group flex flex-col justify-between overflow-hidden rounded-3xl border bg-white shadow-[0_18px_45px_-30px_rgba(7,15,63,.25)] transition-shadow duration-300 hover:shadow-[0_28px_60px_-24px_rgba(7,15,63,.35)] ${est.borde}`}
              >
                <div>
                  <div className={`relative overflow-hidden px-6 py-5 ${est.cabecera}`}>
                    <div
                      aria-hidden
                      className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,rgba(255,255,255,0)_18%,rgba(255,255,255,0.34)_46%,rgba(255,255,255,0.08)_54%,rgba(255,255,255,0)_78%)] transition-transform duration-700 group-hover:translate-x-[35%]"
                    />
                    <div className="relative flex items-center justify-between gap-2">
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold ${est.pildora}`}>
                        {PAGINA_LIZZO.niveles.etiquetaNivel} 0{nivel.numero}
                      </span>
                      <Award className={`size-5 ${est.icono}`} />
                    </div>
                    <h3 className="relative mt-3 font-display text-3xl font-extrabold tracking-[-0.03em]">
                      {nivel.nombre}
                    </h3>
                  </div>

                  <div className="px-6 pt-5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-niebla">
                      {PAGINA_LIZZO.niveles.etiquetaBeneficios}
                    </p>
                    <ul className="mt-2.5 space-y-2 text-sm text-tinta/85">
                      {nivel.beneficios.map((ben) => (
                        <li key={ben} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#067647]" />
                          <span>{ben}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="p-6 pt-5">
                  <div className="rounded-2xl bg-fondo/80 p-4">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-marca">
                      {PAGINA_LIZZO.niveles.etiquetaCompa}
                    </p>
                    <ul className="mt-2 space-y-1.5 text-sm font-semibold text-tinta">
                      {nivel.compa.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <Sparkles className="mt-0.5 size-4 shrink-0 text-[#F6B51E]" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </motion.article>
            )
          })}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: false, amount: 0.15 }}
          transition={{ duration: 0.45, ease: EASE_OUT }}
          className="mt-6 overflow-hidden rounded-3xl border border-tinta/10 bg-white shadow-[0_18px_45px_-30px_rgba(7,15,63,.25)] transition-shadow hover:shadow-[0_24px_55px_-28px_rgba(7,15,63,.3)]"
        >
          <div className="border-b border-tinta/10 px-6 py-4">
            <h3 className="font-display text-lg font-extrabold text-tinta">
              {PAGINA_LIZZO.niveles.tituloComparativa}
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-tinta/10">
                  <th className="w-[46%] bg-[#E7ECF4] px-6 py-4 text-xs font-bold text-tinta/85">
                    <span className="inline-flex items-center gap-2">
                      <span className="size-2 rounded-full bg-niebla/60" />
                      {PAGINA_LIZZO.niveles.etiquetaHoy}
                    </span>
                  </th>
                  <th className="w-[54%] bg-gradient-to-r from-[#070F3F] to-[#0B1FA0] px-6 py-4 text-xs font-bold text-white">
                    <span className="inline-flex items-center gap-2">
                      <Sparkles className="size-3.5 text-[#F6B51E]" />
                      <span>{PAGINA_LIZZO.niveles.etiquetaConCompa}</span>
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-tinta/8">
                {PAGINA_LIZZO.niveles.comparativa.map(([hoy, compa]) => (
                  <tr key={hoy} className="group transition-colors">
                    <td className="bg-[#F7F9FC] px-6 py-4 align-top font-medium text-tinta/80 group-hover:bg-[#EEF2F7]">
                      {hoy}
                    </td>
                    <td className="border-l-4 border-l-[#F6B51E] bg-[#E7EEFF]/70 px-6 py-4 align-top font-semibold text-[#070F3F] group-hover:bg-[#E7EEFF]">
                      <div className="flex items-start gap-2.5">
                        <span className="mt-1 size-2 shrink-0 rounded-full bg-[#0B1FA0] ring-2 ring-[#F6B51E]" />
                        <span>{compa}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="border-t border-tinta/10 bg-fondo/40 px-6 py-3 text-xs text-niebla">
            {PAGINA_LIZZO.niveles.fuenteTexto}{' '}
            <a
              href={PAGINA_LIZZO.niveles.fuenteUrl}
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-marca hover:underline"
            >
              {PAGINA_LIZZO.niveles.fuenteEnlace}
            </a>
          </p>
        </motion.div>
        </FocoTutorial>
      </div>
    </section>
  )
}

// ============================================================================
// 3. CLIENTES EN JUEGO (CONECTADO A 702 CUOTAS Y CLI*)
// ============================================================================
export function ClientesEnJuego({ resumen, onAbrirCaso, onVerCelular }) {
  const [filtro, setFiltro] = useState('todos')
  const [busqueda, setBusqueda] = useState('')
  const [pagina, setPagina] = useState(1)

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase()
    return resumen.enJuegoLista.filter((c) => {
      if (filtro === 'recordatorio' && !c.tieneRecordatorio) return false
      if (filtro === 'prioritaria' && !c.tienePrioritaria) return false
      if (filtro === 'suben' && c.decision !== 'sube') return false
      if (filtro === 'bajan' && c.decision !== 'baja') return false
      if (q) {
        const coincideCli = c.codigo_cliente.toLowerCase().includes(q)
        const coincideCuota = String(c.n_cuota).includes(q)
        if (!coincideCli && !coincideCuota) return false
      }
      return true
    })
  }, [resumen.enJuegoLista, filtro, busqueda])

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA))
  const paginaActual = Math.min(pagina, totalPaginas)
  const inicio = (paginaActual - 1) * POR_PAGINA
  const visibles = filtrados.slice(inicio, inicio + POR_PAGINA)

  return (
    <section id="lizzo-juego" className="scroll-mt-32 py-12 lg:py-16">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-14">
        <div className="rounded-3xl border border-tinta/10 bg-white p-6 shadow-[0_18px_45px_-30px_rgba(7,15,63,.25)] lg:p-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-marca/15 bg-marca-suave px-3 py-1 text-[11px] font-bold text-marca">
                <BellRing className="size-3.5" />
                {PAGINA_LIZZO.juego.etiqueta}
              </span>
              <h2 className="mt-3 font-display text-3xl font-extrabold tracking-[-0.03em] text-tinta sm:text-4xl">
                {PAGINA_LIZZO.juego.titulo}
              </h2>
              <p className="mt-2 text-base leading-relaxed text-niebla">
                {PAGINA_LIZZO.juego.bajada}
              </p>
            </div>

            <dl className="grid grid-cols-3 items-stretch gap-3">
              <div className="flex flex-col justify-between rounded-2xl bg-fondo/80 px-4 py-3">
                <dt className="text-[11px] font-medium text-niebla">En juego</dt>
                <dd className="mt-1 font-display text-2xl font-extrabold tabular-nums text-tinta">
                  {resumen.totalEnJuego}
                </dd>
              </div>
              <div className="flex flex-col justify-between rounded-2xl bg-[#ECFDF3] px-4 py-3">
                <dt className="text-[11px] font-medium text-[#067647]">Suben si pagan</dt>
                <dd className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[#067647]">
                  {resumen.suben}
                </dd>
              </div>
              <div className="flex flex-col justify-between rounded-2xl bg-[#FFF1EB] px-4 py-3">
                <dt className="text-[11px] font-medium text-[#D9480F]">Bajan si fallan</dt>
                <dd className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[#D9480F]">
                  {resumen.bajan}
                </dd>
              </div>
            </dl>
          </div>

          <div className="mt-6 flex flex-col gap-3 border-t border-tinta/10 pt-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar clientes en juego">
              {PAGINA_LIZZO.juego.filtros.map((f) => {
                const activo = filtro === f.id
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      setFiltro(f.id)
                      setPagina(1)
                    }}
                    className={`relative cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      activo
                        ? 'text-white'
                        : 'border border-tinta/10 bg-fondo/80 text-niebla hover:text-tinta'
                    }`}
                  >
                    {activo && (
                      <motion.span
                        layoutId="lizzo-filtro-activo"
                        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-tinta"
                      />
                    )}
                    <span className="relative z-10">{f.etiqueta}</span>
                  </button>
                )
              })}
            </div>

            <div className="relative w-full lg:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-3.5 -translate-y-1/2 text-niebla" />
              <input
                value={busqueda}
                onChange={(e) => {
                  setBusqueda(e.target.value)
                  setPagina(1)
                }}
                placeholder={PAGINA_LIZZO.juego.buscarPlaceholder}
                aria-label={PAGINA_LIZZO.juego.buscarPlaceholder}
                className="w-full rounded-full border border-tinta/12 bg-fondo/80 py-2 pr-4 pl-9 text-xs text-tinta placeholder:text-niebla/75 outline-none transition-shadow focus:ring-2 focus:ring-[#85C8FF]"
              />
            </div>
          </div>

          <div className="mt-5 grid items-stretch gap-3 md:grid-cols-2">
            <AnimatePresence mode="popLayout">
            {visibles.map((c) => {
              const probPct = Math.round(c.probabilidad * 100)
              const esAlertaAlta = c.tienePrioritaria || c.probabilidad >= 0.5
              return (
                <motion.article
                  key={c.codigo_cliente}
                  layout
                  initial={{ opacity: 0, scale: 0.96, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: -8 }}
                  whileHover={{ y: -3, boxShadow: '0 16px 34px -20px rgba(7,15,63,0.28)' }}
                  transition={{ duration: 0.24, ease: EASE_OUT }}
                  className="flex flex-col justify-between rounded-2xl border border-tinta/10 bg-fondo/80 p-4 transition-colors hover:border-marca/35 hover:bg-white"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-lg font-extrabold tabular-nums text-tinta">
                          {c.codigo_cliente}
                        </span>
                        <span className="rounded-full border border-tinta/10 bg-white px-2.5 py-0.5 text-[11px] font-bold text-tinta">
                          {c.nivelActual}
                        </span>
                        {c.tieneRecordatorio && (
                          <span className="rounded-full bg-[#FEF6E7] px-2.5 py-0.5 text-[11px] font-bold text-[#B54708]">
                            {PAGINA_LIZZO.juego.etiquetaRecordatorio}
                          </span>
                        )}
                        {c.tienePrioritaria && (
                          <span className="rounded-full bg-[#FFF1EB] px-2.5 py-0.5 text-[11px] font-bold text-[#D9480F]">
                            {PAGINA_LIZZO.juego.etiquetaPrioritaria}
                          </span>
                        )}
                      </div>

                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          c.decision === 'sube'
                            ? 'bg-[#ECFDF3] text-[#067647]'
                            : 'bg-[#FFF1EB] text-[#D9480F]'
                        }`}
                      >
                        {c.decision === 'sube'
                          ? PAGINA_LIZZO.juego.etiquetaSube
                          : PAGINA_LIZZO.juego.etiquetaBaja}
                      </span>
                    </div>

                    <dl className="mt-3 grid grid-cols-3 items-stretch gap-2 rounded-xl bg-white px-3 py-2.5 text-xs">
                      <div className="flex flex-col justify-between">
                        <dt className="text-[11px] text-niebla">{PAGINA_LIZZO.juego.etiquetaCuota}</dt>
                        <dd className="mt-0.5 font-bold tabular-nums text-tinta">
                          #{c.n_cuota}
                        </dd>
                      </div>
                      <div className="flex flex-col justify-between">
                        <dt className="text-[11px] text-niebla">{PAGINA_LIZZO.juego.etiquetaVencimiento}</dt>
                        <dd className="mt-0.5 font-bold tabular-nums text-tinta">
                          {formatearFecha(c.fecha_esperada)}
                        </dd>
                      </div>
                      <div className="flex flex-col justify-between">
                        <dt className="text-[11px] text-niebla">{PAGINA_LIZZO.juego.etiquetaRiesgo}</dt>
                        <dd className={`mt-0.5 font-extrabold tabular-nums ${esAlertaAlta ? 'text-[#D9480F]' : 'text-[#0B1FA0]'}`}>
                          {probPct}%
                        </dd>
                      </div>
                    </dl>

                    <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-tinta/10">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.min(100, Math.max(6, probPct))}%`,
                          background: esAlertaAlta ? '#D9480F' : c.tieneRecordatorio ? '#F6B51E' : '#0B1FA0',
                        }}
                      />
                    </div>
                  </div>

                  <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-tinta/8 pt-3">
                    <span className="text-[11px] font-medium tabular-nums text-niebla">
                      {PAGINA_LIZZO.juego.etiquetaRacha} {c.racha} cuotas
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {onAbrirCaso && (
                        <button
                          type="button"
                          onClick={() => onAbrirCaso(c.codigo_cliente)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-tinta px-3 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-marca"
                        >
                          <UserCheck className="size-3.5" />
                          {PAGINA_LIZZO.juego.botonCaso}
                        </button>
                      )}
                      {onVerCelular && (
                        <button
                          type="button"
                          onClick={() => onVerCelular(c.codigo_cliente)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-tinta/15 bg-white px-3 py-1.5 text-[11px] font-bold text-tinta transition-colors hover:bg-acento/20"
                        >
                          <Smartphone className="size-3.5 text-marca" />
                          {PAGINA_LIZZO.juego.botonCelular}
                        </button>
                      )}
                    </div>
                  </div>
                </motion.article>
              )
            })}
            </AnimatePresence>
          </div>

          {visibles.length === 0 && (
            <p className="mt-5 rounded-2xl bg-fondo/80 py-8 text-center text-sm text-niebla">
              {PAGINA_LIZZO.juego.sinResultados}
            </p>
          )}

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-tinta/10 pt-4 text-xs text-niebla">
            <span className="tabular-nums">
              {filtrados.length === 0
                ? '0 clientes'
                : `Mostrando ${inicio + 1}–${Math.min(inicio + POR_PAGINA, filtrados.length)} de ${filtrados.length} clientes`}
            </span>
            {totalPaginas > 1 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={paginaActual === 1}
                  onClick={() => setPagina((p) => Math.max(1, p - 1))}
                  className="cursor-pointer rounded-full border border-tinta/12 bg-fondo px-3 py-1 font-semibold text-tinta hover:bg-acento/20 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Anterior
                </button>
                <span className="px-2 font-semibold tabular-nums text-tinta">
                  {paginaActual} / {totalPaginas}
                </span>
                <button
                  type="button"
                  disabled={paginaActual === totalPaginas}
                  onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
                  className="cursor-pointer rounded-full border border-tinta/12 bg-fondo px-3 py-1 font-semibold text-tinta hover:bg-acento/20 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Siguiente
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

// ============================================================================
// 4. CALCULADORA DE VIABILIDAD
// ============================================================================
export function CalculadoraViabilidad() {
  const [sim, setSim] = useState({
    unidades: 350,
    costoAtraso: 120,
    atrasosEvitados: 30,
    incentivoMensual: 6,
  })
  const cambiar = (clave) => (v) => setSim((a) => ({ ...a, [clave]: v }))

  const inversionMensual = sim.unidades * sim.incentivoMensual
  const ahorroMensual = sim.atrasosEvitados * sim.costoAtraso
  const retornoNeto = ahorroMensual - inversionMensual
  const retornoTrimestral = retornoNeto * 3
  const atrasosEquilibrio =
    inversionMensual === 0 ? 0 : Math.ceil(inversionMensual / sim.costoAtraso)
  const maxComparativa = Math.max(1, inversionMensual, ahorroMensual, Math.max(0, retornoTrimestral))

  const barrasComparativas = [
    {
      etiqueta: PAGINA_LIZZO.calculadora.barraCosto,
      valor: inversionMensual,
      color: '#0B1FA0',
      textoValor: soles(inversionMensual),
    },
    {
      etiqueta: PAGINA_LIZZO.calculadora.barraAhorro,
      valor: ahorroMensual,
      color: '#067647',
      textoValor: soles(ahorroMensual),
    },
    {
      etiqueta: PAGINA_LIZZO.calculadora.barraTrimestre,
      valor: Math.max(0, retornoTrimestral),
      color: retornoTrimestral >= 0 ? '#F6B51E' : '#D9480F',
      textoValor:
        retornoTrimestral >= 0
          ? `+${soles(retornoTrimestral)}`
          : `-${soles(Math.abs(retornoTrimestral))}`,
    },
  ]

  return (
    <section id="lizzo-calculadora" className="scroll-mt-32 py-12 lg:py-16">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-14">
        <div className="grid gap-6 rounded-3xl border border-tinta/10 bg-white p-6 shadow-[0_18px_45px_-30px_rgba(7,15,63,.25)] lg:grid-cols-12 lg:p-8">
          <div className="flex flex-col justify-between lg:col-span-5">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-marca/15 bg-marca-suave px-3 py-1 text-[11px] font-bold text-marca">
                <Calculator className="size-3.5" />
                {PAGINA_LIZZO.calculadora.etiqueta}
              </span>
              <h2 className="mt-3 font-display text-3xl font-extrabold tracking-[-0.03em] text-tinta">
                {PAGINA_LIZZO.calculadora.titulo}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-niebla">
                {PAGINA_LIZZO.calculadora.bajada}
              </p>

              <div className="mt-6 space-y-4">
                <Control
                  etiqueta={PAGINA_LIZZO.calculadora.etiquetaUnidades}
                  valor={sim.unidades}
                  texto={`${sim.unidades} unidades`}
                  min={100}
                  max={498}
                  paso={10}
                  onCambio={cambiar('unidades')}
                />
                <Control
                  etiqueta={PAGINA_LIZZO.calculadora.etiquetaCostoAtraso}
                  valor={sim.costoAtraso}
                  texto={soles(sim.costoAtraso)}
                  min={50}
                  max={250}
                  paso={10}
                  onCambio={cambiar('costoAtraso')}
                />
                <Control
                  etiqueta={PAGINA_LIZZO.calculadora.etiquetaAtrasosEvitados}
                  valor={sim.atrasosEvitados}
                  texto={`${sim.atrasosEvitados} atrasos`}
                  min={5}
                  max={60}
                  paso={5}
                  onCambio={cambiar('atrasosEvitados')}
                />
                <Control
                  etiqueta={PAGINA_LIZZO.calculadora.etiquetaIncentivoUnidad}
                  valor={sim.incentivoMensual}
                  texto={soles(sim.incentivoMensual)}
                  min={0}
                  max={30}
                  paso={2}
                  onCambio={cambiar('incentivoMensual')}
                />
              </div>
            </div>

            <div className="mt-6 rounded-2xl bg-fondo/80 px-4 py-3 text-xs leading-relaxed text-niebla">
              {PAGINA_LIZZO.calculadora.etiquetaEquilibrio}:{' '}
              <b className="text-tinta">
                {atrasosEquilibrio === 0
                  ? 'costo cero en incentivos'
                  : `se paga evitando ${atrasosEquilibrio} atrasos al mes`}
              </b>
              .
            </div>
          </div>

          <div className="flex flex-col justify-between gap-4 lg:col-span-7">
            <dl className="grid items-stretch gap-3 sm:grid-cols-3">
              <div className="flex flex-col justify-between rounded-2xl bg-fondo/80 p-4">
                <dt className="text-xs font-medium text-niebla">
                  {PAGINA_LIZZO.calculadora.etiquetaInversion}
                </dt>
                <div className="mt-3">
                  <dd className="font-display text-2xl font-extrabold tabular-nums text-tinta sm:text-3xl">
                    {soles(inversionMensual)}
                  </dd>
                  <p className="mt-1 text-[11px] text-niebla">
                    {sim.unidades} unidades x {soles(sim.incentivoMensual)}
                  </p>
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-2xl bg-[#ECFDF3] p-4">
                <dt className="text-xs font-medium text-[#067647]">
                  {PAGINA_LIZZO.calculadora.etiquetaAhorroMensual}
                </dt>
                <div className="mt-3">
                  <dd className="font-display text-2xl font-extrabold tabular-nums text-[#067647] sm:text-3xl">
                    {soles(ahorroMensual)}
                  </dd>
                  <p className="mt-1 text-[11px] text-[#067647]/80">
                    {sim.atrasosEvitados} atrasos x {soles(sim.costoAtraso)}
                  </p>
                </div>
              </div>

              <div
                className={`flex flex-col justify-between rounded-2xl p-4 ${
                  retornoNeto >= 0 ? 'bg-[#E7EEFF]' : 'bg-[#FFF1EB]'
                }`}
              >
                <dt
                  className={`text-xs font-medium ${
                    retornoNeto >= 0 ? 'text-[#0B1FA0]' : 'text-[#D9480F]'
                  }`}
                >
                  {PAGINA_LIZZO.calculadora.etiquetaRetornoNeto}
                </dt>
                <div className="mt-3">
                  <dd
                    className={`font-display text-2xl font-extrabold tabular-nums sm:text-3xl ${
                      retornoNeto >= 0 ? 'text-[#0B1FA0]' : 'text-[#D9480F]'
                    }`}
                  >
                    {retornoNeto >= 0
                      ? `+${soles(retornoNeto)}`
                      : `-${soles(Math.abs(retornoNeto))}`}
                  </dd>
                  <p className="mt-1 text-[11px] text-niebla">
                    Ahorro mensual menos incentivo
                  </p>
                </div>
              </div>
            </dl>

            <div className="rounded-2xl bg-fondo/80 p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-tinta">
                  <BarChart3 className="size-4 text-marca" />
                  {PAGINA_LIZZO.calculadora.etiquetaComparativa}
                </span>
                <span className="text-[11px] font-medium tabular-nums text-niebla">
                  Equilibrio: {atrasosEquilibrio} atrasos/mes
                </span>
              </div>

              <div className="mt-4 space-y-3.5">
                {barrasComparativas.map((b) => {
                  const ancho = Math.max(8, Math.min(100, (b.valor / maxComparativa) * 100))
                  return (
                    <div key={b.etiqueta}>
                      <div className="flex items-baseline justify-between gap-2 text-xs">
                        <span className="font-medium text-tinta">{b.etiqueta}</span>
                        <b className="font-display text-sm font-extrabold tabular-nums text-tinta">
                          {b.textoValor}
                        </b>
                      </div>
                      <div className="mt-1.5 h-3 w-full overflow-hidden rounded-full bg-white">
                        <motion.div
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: ancho / 100 }}
                          transition={{ duration: 0.4, ease: EASE_OUT }}
                          className="h-full w-full origin-left rounded-full"
                          style={{ background: b.color }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            <p className="text-xs text-niebla">{PAGINA_LIZZO.calculadora.notaPiloto}</p>
          </div>
        </div>
      </div>
    </section>
  )
}

// ============================================================================
// 5. IDEAS CON RESPALDO
// ============================================================================
export function IdeasConRespaldo() {
  const tonoHallazgo = {
    verde: {
      fondo: 'bg-[#ECFDF3]',
      texto: 'text-[#067647]',
      borde: 'border-[#067647]/20',
    },
    acento: {
      fondo: 'bg-[#FEF6E7]',
      texto: 'text-[#B54708]',
      borde: 'border-[#F6B51E]/40',
    },
    marca: {
      fondo: 'bg-[#E7EEFF]',
      texto: 'text-[#0B1FA0]',
      borde: 'border-[#0B1FA0]/20',
    },
  }

  return (
    <section id="lizzo-ideas" className="scroll-mt-32 py-12 lg:py-16">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-14">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-marca/15 bg-marca-suave px-3 py-1 text-[11px] font-bold text-marca">
            <Lightbulb className="size-3.5" />
            {PAGINA_LIZZO.ideas.etiqueta}
          </span>
          <h2 className="mt-3 font-display text-3xl font-extrabold tracking-[-0.03em] text-tinta sm:text-4xl">
            {PAGINA_LIZZO.ideas.titulo}
          </h2>
          <p className="mt-2 text-base leading-relaxed text-niebla">
            {PAGINA_LIZZO.ideas.bajada}
          </p>
        </div>

        <p className="mt-8 text-xs font-bold uppercase tracking-wider text-niebla">
          {PAGINA_LIZZO.ideas.hallazgosTitulo}
        </p>
        <div className="mt-3 grid items-stretch gap-5 md:grid-cols-3">
          {PAGINA_LIZZO.ideas.hallazgos.map((h, idx) => {
            const t = tonoHallazgo[h.tono] ?? tonoHallazgo.marca
            return (
              <motion.article
                key={h.titulo}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                whileHover={{ y: -5, scale: 1.015 }}
                viewport={{ once: false, amount: 0.15 }}
                transition={{ duration: 0.35, delay: idx * 0.06, ease: EASE_OUT }}
                className={`flex flex-col justify-between rounded-3xl border bg-white p-6 shadow-[0_18px_45px_-30px_rgba(7,15,63,.25)] transition-shadow duration-300 hover:shadow-[0_26px_55px_-22px_rgba(7,15,63,.32)] ${t.borde}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`rounded-full px-3 py-1 text-[11px] font-bold ${t.fondo} ${t.texto}`}>
                      {h.etiqueta}
                    </span>
                    <TrendingUp className={`size-4 ${t.texto}`} />
                  </div>
                  <p className={`mt-4 font-display text-4xl font-extrabold tabular-nums ${t.texto}`}>
                    {h.metrica}
                  </p>
                  <h3 className="mt-2 font-display text-lg font-extrabold leading-snug text-tinta">
                    {h.titulo}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-niebla">{h.detalle}</p>
                </div>
              </motion.article>
            )
          })}
        </div>

        <p className="mt-10 text-xs font-bold uppercase tracking-wider text-niebla">
          {PAGINA_LIZZO.ideas.respaldoTitulo}
        </p>
        <ul className="mt-3 grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {EVIDENCIA.map((ev, idx) => (
            <motion.li
              key={ev.idea}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              whileHover={{ y: -4, scale: 1.01 }}
              viewport={{ once: false, amount: 0.15 }}
              transition={{ duration: 0.35, delay: idx * 0.05, ease: EASE_OUT }}
              className="flex flex-col justify-between rounded-3xl border border-tinta/10 bg-white p-6 shadow-[0_18px_45px_-30px_rgba(7,15,63,.25)] transition-shadow duration-300 hover:border-marca/25 hover:shadow-[0_24px_50px_-22px_rgba(7,15,63,.3)]"
            >
              <div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="size-4 shrink-0 text-marca" />
                  <h3 className="font-display text-lg font-extrabold leading-snug text-tinta">
                    {ev.idea}
                  </h3>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-tinta/85">{ev.texto}</p>
              </div>
              <p className="mt-4 border-t border-tinta/10 pt-3 text-xs leading-relaxed text-niebla">
                {ev.fuente}{' '}
                <a
                  href={ev.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-marca underline-offset-2 hover:underline"
                >
                  {PAGINA_LIZZO.ideas.enlaceTexto}
                  <ExternalLink className="size-3" />
                </a>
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
export default function Puntualidad({ cuotas = [], onAbrirCaso, onVerCelular, guiaMvp, onCerrarGuia }) {
  const [s, setS] = useState(SUPUESTOS)
  const [seccionActiva, setSeccionActiva] = useState('lizzo-niveles')

  const resumen = useMemo(() => resumirClientesLizzo(cuotas, s), [cuotas, s])

  useEffect(() => {
    const ids = PAGINA_LIZZO.hero.navegacion.map(([id]) => id)
    const observar = () => {
      const y = window.scrollY + 220
      let actual = ids[0]
      for (const id of ids) {
        const el = document.getElementById(id)
        if (el && el.offsetTop <= y) actual = id
      }
      setSeccionActiva(actual)
    }
    window.addEventListener('scroll', observar, { passive: true })
    observar()
    return () => window.removeEventListener('scroll', observar)
  }, [])

  return (
    <div aria-labelledby="titulo-puntualidad">
      <HeroLizzo resumen={resumen} seccionActiva={seccionActiva} onNavegar={irASeccion} />
      <BarraProgresoLizzo seccionActiva={seccionActiva} onNavegar={irASeccion} />
      <NivelesBeneficios guiaMvp={guiaMvp} onCerrarGuia={onCerrarGuia} />
      <ClientesEnJuego resumen={resumen} onAbrirCaso={onAbrirCaso} onVerCelular={onVerCelular} />
      <CalculadoraViabilidad />
      <IdeasConRespaldo />
    </div>
  )
}
