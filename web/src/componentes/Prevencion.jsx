import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AnimatePresence,
  animate,
  motion,
  useInView,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react'
import {
  ArrowRight,
  CalendarClock,
  ChevronDown,
  GitBranch,
  MessageSquare,
  PhoneOff,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Split,
  Target,
  UserCheck,
  Wrench,
} from 'lucide-react'
import { obtenerPrevencionCuotas } from '../api.js'
import { FocoTutorial } from './comunes.jsx'
import Simulador, { REGLA_BASE, clasificarCuotasConRegla } from './Simulador.jsx'
import {
  CARRILES_ACCION,
  EXPLORADOR_CUOTAS,
  PAGINA_PREVENCION,
  PILOTO_VALIDACION,
  PROTOCOLO_CARRILES,
  SECCION_DISTRIBUCION,
} from '../prevencion.js'

const EASE_OUT = [0.22, 1, 0.36, 1]
const POR_PAGINA = 25

const MAPA_CARRIL = Object.fromEntries(CARRILES_ACCION.map((c) => [c.id, c]))

const TONO_ETAPA = {
  azul: {
    franja: 'bg-gradient-to-r from-[#0B1FA0] to-[#85C8FF]',
    tag: 'bg-[#E7EEFF] text-[#0B1FA0] border-[#0B1FA0]/15',
    dato: 'text-[#0B1FA0]',
    canal: 'bg-[#E7EEFF] text-[#0B1FA0]',
    brillo: 'rgba(11, 31, 160, 0.09)',
    icono: PhoneOff,
  },
  ambar: {
    franja: 'bg-gradient-to-r from-[#F6B51E] to-[#FDE68A]',
    tag: 'bg-[#FEF6E7] text-[#B54708] border-[#F6B51E]/35',
    dato: 'text-[#B54708]',
    canal: 'bg-[#FEF6E7] text-[#B54708]',
    brillo: 'rgba(246, 181, 30, 0.16)',
    icono: CalendarClock,
  },
  coral: {
    franja: 'bg-gradient-to-r from-[#D9480F] to-[#F6B51E]',
    tag: 'bg-[#FFF1EB] text-[#D9480F] border-[#D9480F]/20',
    dato: 'text-[#D9480F]',
    canal: 'bg-[#FFF1EB] text-[#D9480F]',
    brillo: 'rgba(217, 72, 15, 0.1)',
    icono: Split,
  },
  cielo: {
    franja: 'bg-gradient-to-r from-[#0A8BE8] to-[#85C8FF]',
    tag: 'bg-[#EAF5FF] text-[#0A8BE8] border-[#0A8BE8]/20',
    dato: 'text-[#0A8BE8]',
    canal: 'bg-[#EAF5FF] text-[#0A8BE8]',
    brillo: 'rgba(10, 139, 232, 0.1)',
    icono: Wrench,
  },
}

function NumeroAnimado({ valor, decimales = 0, sufijo = '' }) {
  const ref = useRef(null)
  const enVista = useInView(ref, { once: true, margin: '-40px' })
  const [mostrar, setMostrar] = useState(0)

  useEffect(() => {
    if (!enVista) return
    const ctrl = animate(0, Number(valor), {
      duration: 1.2,
      ease: EASE_OUT,
      onUpdate: (v) => setMostrar(v),
    })
    return () => ctrl.stop()
  }, [enVista, valor])

  const formateado =
    decimales > 0 ? mostrar.toFixed(decimales) : Math.round(mostrar).toLocaleString('es-PE')

  return (
    <span ref={ref} className="tabular-nums">
      {formateado}
      {sufijo}
    </span>
  )
}

// Tarjeta con elevación suave al pasar el ratón
function TarjetaReactiva({
  children,
  className = '',
  as = 'div',
  brillo: _brillo,
  ...props
}) {
  const Comp = motion[as] || motion.div

  return (
    <Comp
      whileHover={{ y: -4, transition: { duration: 0.2, ease: EASE_OUT } }}
      whileTap={{ scale: 0.99 }}
      className={`relative overflow-hidden ${className}`}
      {...props}
    >
      <div className="relative z-10 flex h-full flex-col justify-between">{children}</div>
    </Comp>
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

function irASeccion(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

// ============================================================================
// 1. HERO EJECUTIVO DE EXTREMO A EXTREMO (Cursor + Parallax por Scroll + Brillos)
// ============================================================================
function HeroPrevencion({ estadisticas, seccionActiva, onNavegar }) {
  const heroRef = useRef(null)

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  })
  const parallaxTexto = useTransform(scrollYProgress, [0, 1], [0, 28])
  const parallaxKpis = useTransform(scrollYProgress, [0, 1], [0, -22])

  return (
    <section
      ref={heroRef}
      className="banda relative w-full overflow-hidden text-white"
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <motion.div
          animate={{
            x: [-40, 80, 15, -55, -40],
            y: [-15, 35, 65, 10, -15],
            scale: [1, 1.08, 0.96, 1.04, 1],
          }}
          transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-28 right-[10%] size-[420px] rounded-full bg-[#F6B51E]/14 blur-[125px]"
        />
        <motion.div
          animate={{
            x: [50, -80, -10, 65, 50],
            y: [30, -20, -55, 15, 30],
            scale: [1.04, 0.96, 1.08, 0.98, 1.04],
          }}
          transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -bottom-32 left-[4%] size-[380px] rounded-full bg-[#85C8FF]/12 blur-[125px]"
        />
      </div>

      <div className="relative mx-auto max-w-[1440px] px-5 pt-10 pb-12 sm:px-8 lg:px-14 lg:pt-14 lg:pb-16">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
          <motion.div
            style={{ y: parallaxTexto }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: EASE_OUT }}
            className="lg:col-span-7"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-semibold tracking-wide text-white/90 backdrop-blur-md">
              <motion.span
                animate={{ scale: [1, 1.35, 1], opacity: [0.85, 1, 0.85] }}
                transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                className="size-2 rounded-full bg-[#F6B51E] shadow-[0_0_10px_#F6B51E]"
              />
              {PAGINA_PREVENCION.insignia} · {PAGINA_PREVENCION.subtituloInsignia}
            </span>

            <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.03] tracking-[-0.045em] text-white sm:text-5xl lg:text-[3.5rem]">
              {PAGINA_PREVENCION.tituloInicio}
              <span className="bg-gradient-to-r from-[#F6B51E] via-[#FDE68A] to-[#85C8FF] bg-clip-text text-transparent">
                {PAGINA_PREVENCION.tituloResalte}
              </span>
            </h1>

            <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg">
              {PAGINA_PREVENCION.bajada}
            </p>

            <ul className="mt-5 flex flex-wrap gap-2">
              {PAGINA_PREVENCION.etiquetasHero.map((tag) => (
                <li
                  key={tag}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.06] px-3 py-1 text-xs font-medium text-white/85 transition-colors hover:border-[#F6B51E]/40 hover:bg-white/[0.11]"
                >
                  <Sparkles className="size-3 text-[#F6B51E]" />
                  {tag}
                </li>
              ))}
            </ul>
          </motion.div>

          {/* Bento asimétrico de KPIs con parallax inverso */}
          <motion.div
            style={{ y: parallaxKpis }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1, ease: EASE_OUT }}
            className="grid gap-3 sm:grid-cols-2 lg:col-span-5"
          >
            <TarjetaReactiva
              brillo="rgba(246, 181, 30, 0.28)"
              className="sm:col-span-2 rounded-2xl border border-[#F6B51E]/40 bg-[#F6B51E]/14 px-5 py-4 backdrop-blur-md"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#FDE68A]">
                  {PAGINA_PREVENCION.kpis.principal.etiqueta}
                </span>
                <span className="rounded-full bg-[#F6B51E]/25 px-2.5 py-0.5 text-[11px] font-bold text-[#FDE68A]">
                  Ahorro operativo
                </span>
              </div>
              <p className="mt-1.5 font-display text-4xl font-extrabold text-white">
                <NumeroAnimado
                  valor={estadisticas?.porcentaje_sin_llamada ?? 50.1}
                  decimales={1}
                  sufijo={PAGINA_PREVENCION.kpis.principal.sufijo}
                />
              </p>
              <p className="mt-1 text-xs text-white/75">
                {PAGINA_PREVENCION.kpis.principal.subtitulo}
              </p>
            </TarjetaReactiva>

            {PAGINA_PREVENCION.kpis.secundarios.map((kpi) => {
              const valor =
                kpi.id === 'clientes'
                  ? (estadisticas?.clientes_unicos ?? 351)
                  : (estadisticas?.total_cuotas ?? 702)
              return (
                <TarjetaReactiva
                  key={kpi.id}
                  brillo="rgba(133, 200, 255, 0.22)"
                  className="rounded-2xl border border-white/12 bg-white/[0.07] px-4 py-3.5 backdrop-blur-md"
                >
                  <p className="text-[11px] font-medium text-white/70">{kpi.etiqueta}</p>
                  <p className="mt-1 font-display text-2xl font-extrabold text-white sm:text-[1.75rem]">
                    <NumeroAnimado valor={valor} />
                  </p>
                  <p className="mt-0.5 text-[11px] text-white/60">{kpi.subtitulo}</p>
                </TarjetaReactiva>
              )
            })}
          </motion.div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/12 pt-5">
          <nav aria-label="Secciones de prevención" className="flex flex-wrap gap-2">
            {PAGINA_PREVENCION.navegacion.map(([id, texto]) => {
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
          <p className="text-xs text-white/65">{PAGINA_PREVENCION.notaPieHero}</p>
        </div>
      </div>
    </section>
  )
}

// ============================================================================
// 2. BARRA FLOTANTE DE PROGRESO Y PÍLDORA DESLIZANTE POR SCROLL
// ============================================================================
function BarraProgresoPrevencion({ seccionActiva, onNavegar }) {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 180, damping: 30, restDelta: 0.001 })

  return (
    <div className="sticky top-[74px] z-30 border-b border-tinta/10 bg-white/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-5 py-2.5 sm:px-8 lg:px-14">
        <div className="flex items-center gap-2 text-xs font-semibold text-tinta">
          <span className="size-2 rounded-full bg-[#F6B51E]" />
          <span>Millennium · Lizzo — Prevención temprana</span>
        </div>
        <nav className="flex flex-wrap items-center gap-1" aria-label="Navegación rápida de prevención">
          {PAGINA_PREVENCION.navegacion.map(([id, texto]) => {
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
                    layoutId="prevencion-nav-activo"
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
// 3. DISTRIBUCIÓN OPERATIVA (Barra reactiva al scroll + Asimetría 5/7)
// ============================================================================
function SeccionDistribucion({
  datos,
  error,
  distribucion,
  estadisticas,
  filtroAccion,
  onFiltrarYExplorar,
  guiaMvp,
  onCerrarGuia,
}) {
  const [carrilActivoId, setCarrilActivoId] = useState(CARRILES_ACCION[0].id)
  const destacado =
    distribucion.find((d) => d.id === carrilActivoId) ?? distribucion[0] ?? CARRILES_ACCION[0]

  return (
    <section className="py-12 lg:py-16">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-14">
        <FocoTutorial
          id="prevencion-distribucion"
          activo={guiaMvp?.ancla === 'prevencion-distribucion'}
          texto={guiaMvp?.guia}
          onCerrar={onCerrarGuia}
          className="rounded-3xl p-2"
        >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-marca/15 bg-marca-suave px-3 py-1 text-[11px] font-bold text-marca">
              <ShieldCheck className="size-3.5" />
              {SECCION_DISTRIBUCION.etiqueta}
            </span>
            <h2 className="mt-3 font-display text-3xl font-extrabold tracking-[-0.03em] text-tinta sm:text-4xl">
              {SECCION_DISTRIBUCION.titulo}
            </h2>
            <p className="mt-2 text-base leading-relaxed text-niebla">
              {SECCION_DISTRIBUCION.texto}
            </p>
          </div>
          <p className="rounded-full border border-tinta/10 bg-white px-4 py-2 text-xs font-medium text-niebla shadow-xs">
            {SECCION_DISTRIBUCION.ayudaHover}
          </p>
        </div>

        {error && (
          <p role="alert" className="mt-6 rounded-2xl bg-[#FFF1EB] px-4 py-3 text-sm text-[#D9480F]">
            No se pudo cargar el detalle de cuotas preventivas: {error}
          </p>
        )}

        {!datos && !error ? (
          <div className="mt-8 grid gap-4 lg:grid-cols-12">
            <span className="esqueleto h-60 rounded-3xl lg:col-span-5" />
            <span className="esqueleto h-60 rounded-3xl lg:col-span-7" />
          </div>
        ) : (
          <>
            {/* Barra segmentada de ancho completo con respuesta al cursor */}
            <div className="mt-8 rounded-3xl border border-tinta/10 bg-white p-5 shadow-[0_18px_45px_-30px_rgba(7,15,63,.22)] sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-tinta">{SECCION_DISTRIBUCION.etiquetaBarra}</span>
                <span className="rounded-full bg-fondo px-3 py-1 font-semibold tabular-nums text-tinta">
                  {(estadisticas?.total_cuotas ?? 702).toLocaleString('es-PE')} cuotas evaluadas
                </span>
              </div>
              <div className="mt-3.5 flex h-5 overflow-hidden rounded-full bg-gris-claro p-0.5">
                {distribucion.map((item) => (
                  <motion.button
                    key={item.id}
                    type="button"
                    aria-label={`${item.etiquetaCorta}: ${item.cantidad} cuotas`}
                    whileHover={{ scaleY: 1.12 }}
                    onMouseEnter={() => setCarrilActivoId(item.id)}
                    onClick={() => onFiltrarYExplorar(item)}
                    className="h-full cursor-pointer first:rounded-l-full last:rounded-r-full transition-opacity"
                    style={{
                      width: `${Math.max(item.porcentaje, 1.5)}%`,
                      background: item.color,
                      opacity: destacado.id !== item.id ? 0.35 : 1,
                    }}
                  />
                ))}
              </div>
            </div>

            {/* Asimetría balanceada 5 / 7 con tarjeta reactiva al cursor */}
            <div className="mt-6 grid gap-6 lg:grid-cols-12">
              <TarjetaReactiva
                brillo="rgba(11, 31, 160, 0.08)"
                className="rounded-3xl border border-tinta/10 bg-white p-6 shadow-[0_18px_45px_-30px_rgba(7,15,63,.25)] lg:col-span-5 lg:p-8"
              >
                <AnimatePresence mode="wait">
                  <motion.div
                    key={destacado.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2, ease: EASE_OUT }}
                    className="flex h-full flex-col justify-between"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${destacado.fondoSuave} ${destacado.textoColor}`}>
                          <span className="size-2 rounded-full" style={{ background: destacado.color }} />
                          {destacado.prioridad}
                        </span>
                        <span className="rounded-full border border-tinta/10 bg-fondo px-3 py-1 text-xs font-semibold text-niebla">
                          {destacado.canal}
                        </span>
                      </div>

                      <h3 className="mt-5 font-display text-2xl font-extrabold tracking-[-0.03em] text-tinta sm:text-3xl">
                        {destacado.etiquetaCorta}
                      </h3>
                      <p className="mt-1 text-sm font-semibold text-marca">{destacado.subtitulo}</p>

                      <div className="mt-5 flex items-baseline gap-3 rounded-2xl border border-tinta/8 bg-fondo/80 px-5 py-4">
                        <span className="font-display text-4xl font-extrabold tabular-nums text-tinta">
                          {(destacado.cantidad ?? 0).toLocaleString('es-PE')}
                        </span>
                        <span className="text-sm font-medium text-niebla">cuotas</span>
                        <span className={`ml-auto rounded-full px-3 py-1 text-sm font-extrabold tabular-nums ${destacado.fondoSuave} ${destacado.textoColor}`}>
                          {Number(destacado.porcentaje ?? 0).toFixed(1)}%
                        </span>
                      </div>

                      <p className="mt-5 text-sm leading-relaxed text-niebla">
                        {destacado.descripcion}
                      </p>
                    </div>

                    <div className="mt-6 border-t border-tinta/10 pt-5">
                      <p className="text-xs font-bold uppercase tracking-wider text-niebla">
                        Acción operativa
                      </p>
                      <p className="mt-1 text-sm font-semibold text-tinta">{destacado.accionSugerida}</p>
                      <button
                        type="button"
                        onClick={() => onFiltrarYExplorar(destacado)}
                        className="mt-4 inline-flex items-center gap-2 rounded-full bg-tinta px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-marca"
                      >
                        {SECCION_DISTRIBUCION.botonFiltrar}
                        <ArrowRight className="size-3.5" />
                      </button>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </TarjetaReactiva>

              <div className="grid gap-3 sm:grid-cols-2 lg:col-span-7">
                {distribucion.map((item, idx) => {
                  const seleccionado = destacado.id === item.id
                  const filtrado = filtroAccion === item.filtroId
                  return (
                    <motion.button
                      key={item.id}
                      type="button"
                      whileHover={{ y: -3 }}
                      whileTap={{ scale: 0.99 }}
                      onMouseEnter={() => setCarrilActivoId(item.id)}
                      onClick={() => onFiltrarYExplorar(item)}
                      className={`relative flex flex-col justify-between overflow-hidden rounded-2xl border p-4 text-left transition-colors ${
                        idx === 0 ? 'sm:col-span-2' : ''
                      } ${
                        seleccionado || filtrado
                          ? `${item.fondoSuave} ${item.borde} shadow-sm`
                          : 'border-tinta/10 bg-white hover:border-tinta/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 text-xs font-bold text-tinta">
                          <span className="size-2.5 rounded-full" style={{ background: item.color }} />
                          {item.etiquetaCorta}
                        </span>
                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${item.fondoSuave} ${item.textoColor}`}>
                          {item.porcentaje.toFixed(1)}%
                        </span>
                      </div>
                      <div className="mt-3 flex items-baseline justify-between gap-3">
                        <span className="text-xs text-niebla">{item.canal}</span>
                        <span className="font-display text-xl font-extrabold tabular-nums text-tinta">
                          {item.cantidad.toLocaleString('es-PE')} cuotas
                        </span>
                      </div>
                    </motion.button>
                  )
                })}
              </div>
            </div>
          </>
        )}
        </FocoTutorial>
      </div>
    </section>
  )
}

// ============================================================================
// 4. PROTOCOLO EN 4 ETAPAS (Banda oscura reactiva al cursor y al scroll)
// ============================================================================
function SeccionProtocolo() {
  const bandaRef = useRef(null)

  const { scrollYProgress } = useScroll({
    target: bandaRef,
    offset: ['start 82%', 'center 45%'],
  })
  const progresoLinea = useSpring(scrollYProgress, { stiffness: 150, damping: 26 })

  return (
    <section
      ref={bandaRef}
      className="banda relative w-full overflow-hidden py-16 text-white lg:py-22"
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <motion.div
          animate={{
            x: [-35, 70, 15, -45, -35],
            y: [-10, 30, 55, 10, -10],
            scale: [1, 1.07, 0.96, 1.03, 1],
          }}
          transition={{ duration: 19, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-24 left-1/4 size-[420px] rounded-full bg-[#F6B51E]/12 blur-[130px]"
        />
        <motion.div
          animate={{
            x: [45, -65, -10, 55, 45],
            y: [25, -20, -45, 15, 25],
            scale: [1.03, 0.96, 1.07, 0.98, 1.03],
          }}
          transition={{ duration: 23, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -bottom-24 right-[10%] size-[400px] rounded-full bg-[#85C8FF]/12 blur-[130px]"
        />
      </div>

      <div className="relative mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-14">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-[11px] font-bold text-[#FDE68A]">
              <GitBranch className="size-3.5" />
              {PROTOCOLO_CARRILES.etiqueta}
            </span>
            <h2
              id="titulo-prevencion"
              className="mt-3 scroll-mt-32 font-display text-3xl font-extrabold tracking-[-0.03em] text-white sm:text-4xl"
            >
              {PROTOCOLO_CARRILES.titulo}
            </h2>
            <p className="mt-2 text-base leading-relaxed text-white/78">
              {PROTOCOLO_CARRILES.texto}
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-4 py-2 text-xs font-semibold text-white/85 backdrop-blur-md">
            <Target className="size-4 text-[#F6B51E]" />
            <span>Secuencia automática antes del día 7</span>
          </div>
        </div>

        {/* Línea de avance vinculada al scroll */}
        <div className="mt-8 hidden h-1 w-full overflow-hidden rounded-full bg-white/10 xl:block">
          <motion.div
            style={{ scaleX: progresoLinea }}
            className="h-full origin-left bg-gradient-to-r from-[#85C8FF] via-[#F6B51E] to-[#FF8A65]"
          />
        </div>

        <div className="relative mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {PROTOCOLO_CARRILES.carriles.map((etapa, idx) => {
            const estilo = TONO_ETAPA[etapa.tono]
            const Icono = estilo.icono
            return (
              <TarjetaReactiva
                key={etapa.paso}
                as="article"
                brillo={estilo.brillo}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: false, amount: 0.2 }}
                transition={{ duration: 0.4, delay: idx * 0.05, ease: EASE_OUT }}
                className="rounded-3xl border border-white/80 bg-white text-tinta shadow-[0_24px_55px_-28px_rgba(3,8,38,0.65)]"
              >
                <div>
                  <div className={`h-1.5 w-full ${estilo.franja}`} />
                  <div className="p-6 pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${estilo.tag}`}>
                        <Icono className="size-3.5" />
                        {etapa.ventana}
                      </span>
                      <span className="font-display text-sm font-extrabold tabular-nums text-niebla">
                        {etapa.paso}
                      </span>
                    </div>

                    <p className="mt-3 text-[11px] font-bold uppercase tracking-wider text-niebla">
                      {etapa.tag}
                    </p>
                    <h3 className="mt-1 font-display text-xl font-extrabold leading-snug text-tinta">
                      {etapa.titulo}
                    </h3>

                    <div className="mt-5 rounded-2xl border border-tinta/8 bg-fondo px-5 py-5">
                      <p className={`font-display text-4xl font-extrabold leading-none tracking-[-0.03em] tabular-nums sm:text-[2.5rem] ${estilo.dato}`}>
                        {etapa.dato}
                      </p>
                      <p className="mt-2 text-xs font-medium text-niebla">
                        {etapa.datoEtiqueta}
                      </p>
                    </div>

                    <p className="mt-4 text-xs leading-relaxed text-niebla">{etapa.detalle}</p>
                  </div>
                </div>

                <div className="mt-5 border-t border-tinta/10 px-6 pt-4 pb-6">
                  <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${estilo.canal}`}>
                    {etapa.canal}
                  </span>
                  <p className="mt-2 text-xs font-semibold text-tinta">{etapa.accion}</p>
                </div>
              </TarjetaReactiva>
            )
          })}
        </div>
      </div>
    </section>
  )
}

// ============================================================================
// 5. EXPLORADOR PLEGABLE DE CUOTAS PREVENTIVAS
// ============================================================================
function SeccionExplorador({
  abierto,
  setAbierto,
  filtroAccion,
  setFiltroAccion,
  busqueda,
  setBusqueda,
  pagina,
  setPagina,
  filtrados,
  onAbrirCaso,
  onVerCelular,
}) {
  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA))
  const paginaActual = Math.min(pagina, totalPaginas)
  const inicio = (paginaActual - 1) * POR_PAGINA
  const filasPagina = filtrados.slice(inicio, inicio + POR_PAGINA)
  const indices = paginasVisibles(paginaActual, totalPaginas)

  return (
    <section id="prevencion-explorador" className="scroll-mt-32 py-12 lg:py-16">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-14">
        <div className="rounded-3xl border border-tinta/10 bg-white p-6 shadow-[0_18px_45px_-30px_rgba(7,15,63,.25)] lg:p-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-marca/15 bg-marca-suave px-3 py-1 text-[11px] font-bold text-marca">
                <MessageSquare className="size-3.5" />
                {EXPLORADOR_CUOTAS.etiqueta}
              </span>
              <h2 className="mt-3 font-display text-2xl font-extrabold tracking-[-0.03em] text-tinta sm:text-3xl">
                {EXPLORADOR_CUOTAS.titulo}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-niebla">
                {EXPLORADOR_CUOTAS.texto}
              </p>
            </div>
            <div className="rounded-2xl border border-tinta/8 bg-fondo/80 px-4 py-2.5 text-xs tabular-nums text-niebla">
              <b className="text-tinta">{filtrados.length.toLocaleString('es-PE')}</b> cuotas en la vista actual
            </div>
          </div>

          <div className="mt-5 border-t border-tinta/10 pt-4">
            <button
              type="button"
              onClick={() => setAbierto((v) => !v)}
              aria-expanded={abierto}
              className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl bg-fondo px-4 py-3 text-left text-xs font-bold text-tinta transition-colors hover:bg-acento/20"
            >
              <span>{abierto ? EXPLORADOR_CUOTAS.botonCerrar : EXPLORADOR_CUOTAS.botonAbrir}</span>
              <ChevronDown
                className={`size-4 shrink-0 text-tinta/70 transition-transform duration-200 ${abierto ? 'rotate-180' : ''}`}
              />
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
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por acción recomendada">
                        <button
                          type="button"
                          onClick={() => {
                            setFiltroAccion('todas')
                            setPagina(1)
                          }}
                          className={`relative rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                            filtroAccion === 'todas'
                              ? 'text-white'
                              : 'border border-tinta/10 bg-fondo text-niebla hover:text-tinta'
                          }`}
                        >
                          {filtroAccion === 'todas' && (
                            <motion.span
                              layoutId="prevencion-filtro-activo"
                              transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                              className="absolute inset-0 rounded-full bg-tinta"
                            />
                          )}
                          <span className="relative z-10">Todas</span>
                        </button>
                        {CARRILES_ACCION.map((carril) => {
                          const activo = filtroAccion === carril.filtroId
                          return (
                            <button
                              key={carril.filtroId}
                              type="button"
                              onClick={() => {
                                setFiltroAccion(carril.filtroId)
                                setPagina(1)
                              }}
                              className={`relative inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                                activo
                                  ? 'text-white'
                                  : 'border border-tinta/10 bg-fondo text-niebla hover:text-tinta'
                              }`}
                            >
                              {activo && (
                                <motion.span
                                  layoutId="prevencion-filtro-activo"
                                  transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                                  className="absolute inset-0 rounded-full bg-tinta"
                                />
                              )}
                              <span className="relative z-10 inline-flex items-center gap-1.5">
                                <span className="size-2 rounded-full" style={{ background: carril.color }} />
                                {carril.filtroEtiqueta}
                              </span>
                            </button>
                          )
                        })}
                      </div>

                      <div className="relative w-full lg:w-64">
                        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-3.5 -translate-y-1/2 text-niebla" />
                        <input
                          value={busqueda}
                          onChange={(ev) => {
                            setBusqueda(ev.target.value)
                            setPagina(1)
                          }}
                          placeholder={EXPLORADOR_CUOTAS.buscarPlaceholder}
                          aria-label={EXPLORADOR_CUOTAS.buscarPlaceholder}
                          className="w-full rounded-full border border-tinta/12 bg-fondo py-1.5 pr-4 pl-9 text-xs outline-none transition-shadow focus:ring-2 focus:ring-[#85C8FF]"
                        />
                      </div>
                    </div>

                    <div className="mt-4 overflow-x-auto rounded-2xl border border-tinta/10 bg-white">
                      <table className="w-full whitespace-nowrap text-left text-xs">
                        <thead className="bg-fondo text-[11px] text-niebla">
                          <tr>
                            {EXPLORADOR_CUOTAS.columnas.map((col, idx) => (
                              <th
                                key={col}
                                className={`px-3.5 py-2.5 font-semibold ${
                                  idx === 1 ? 'text-center' : idx === 3 || idx === 4 ? 'text-right' : ''
                                }`}
                              >
                                {col}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-tinta/6 tabular-nums">
                          {filasPagina.map((r) => {
                            const carril = MAPA_CARRIL[r.accion_recomendada]
                            return (
                              <tr key={`${r.codigo_cliente}-${r.n_cuota}`} className="transition-colors hover:bg-fondo/70">
                                <td className="px-3.5 py-2.5 font-semibold text-tinta">{r.codigo_cliente}</td>
                                <td className="px-3.5 py-2.5 text-center text-tinta/80">{r.n_cuota}</td>
                                <td className="px-3.5 py-2.5 text-tinta/80">{r.fecha_esperada}</td>
                                <td className="px-3.5 py-2.5 text-right font-medium text-tinta">
                                  {Number(r.dias_atraso_esperados).toFixed(1)} d
                                </td>
                                <td className="px-3.5 py-2.5 text-right font-semibold text-[#067647]">
                                  {(Number(r.prob_autoregularizacion_3d) * 100).toFixed(1)}%
                                </td>
                                <td className="px-3.5 py-2.5">
                                  <span
                                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                      carril ? `${carril.fondoSuave} ${carril.textoColor}` : 'bg-fondo text-niebla'
                                    }`}
                                  >
                                    {carril && (
                                      <span className="size-1.5 rounded-full" style={{ background: carril.color }} />
                                    )}
                                    {carril?.etiquetaCorta || r.accion_recomendada}
                                  </span>
                                </td>
                                <td className="px-3.5 py-2.5">
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => onAbrirCaso?.(r.codigo_cliente)}
                                      className="inline-flex items-center gap-1 rounded-full border border-tinta/12 bg-fondo px-2.5 py-1 text-[11px] font-semibold text-tinta transition-colors hover:bg-marca hover:text-white"
                                    >
                                      <UserCheck className="size-3" />
                                      Casos
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onVerCelular?.(r.codigo_cliente)}
                                      className="inline-flex items-center gap-1 rounded-full border border-tinta/12 bg-fondo px-2.5 py-1 text-[11px] font-semibold text-tinta transition-colors hover:bg-tinta hover:text-white"
                                    >
                                      <Smartphone className="size-3" />
                                      Celular
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            )
                          })}
                          {filasPagina.length === 0 && (
                            <tr>
                              <td colSpan={EXPLORADOR_CUOTAS.columnas.length} className="px-4 py-8 text-center text-xs text-niebla">
                                {EXPLORADOR_CUOTAS.vacio}
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-niebla">
                      <span className="tabular-nums">
                        {filtrados.length === 0
                          ? '0 de 0 cuotas'
                          : `Mostrando ${inicio + 1}–${Math.min(inicio + POR_PAGINA, filtrados.length)} de ${filtrados.length}`}
                      </span>
                      {totalPaginas > 1 && (
                        <nav aria-label="Paginación de cuotas preventivas" className="flex flex-wrap items-center gap-1">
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
      </div>
    </section>
  )
}

// ============================================================================
// 6. PILOTO DE VALIDACIÓN EN OPERACIÓN (Asimetría 4 / 8 + Tarjetas reactivas)
// ============================================================================
function SeccionPiloto() {
  return (
    <section id="prevencion-piloto" className="scroll-mt-32 py-4 lg:py-8">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-14">
        <div className="grid gap-6 rounded-3xl border border-tinta/10 bg-white p-6 shadow-[0_18px_45px_-30px_rgba(7,15,63,.25)] lg:grid-cols-12 lg:p-8">
          <div className="flex flex-col justify-between gap-5 lg:col-span-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-marca/15 bg-marca-suave px-3 py-1 text-[11px] font-bold text-marca">
                {PILOTO_VALIDACION.etiqueta}
              </span>
              <h2 className="mt-3 font-display text-2xl font-extrabold tracking-[-0.03em] text-tinta sm:text-3xl">
                {PILOTO_VALIDACION.titulo}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-niebla">
                {PILOTO_VALIDACION.texto}
              </p>
            </div>

            <TarjetaReactiva
              brillo="rgba(246, 181, 30, 0.2)"
              className="rounded-2xl border border-[#F6B51E]/40 bg-[#FEF6E7] p-4"
            >
              <span className="inline-block w-fit rounded-full bg-[#F6B51E]/25 px-2.5 py-0.5 text-[11px] font-bold text-[#B54708]">
                {PILOTO_VALIDACION.metaEtiqueta}
              </span>
              <p className="mt-2 text-xs font-semibold leading-relaxed text-tinta">
                {PILOTO_VALIDACION.meta}
              </p>
            </TarjetaReactiva>
          </div>

          <ol className="grid gap-4 sm:grid-cols-2 lg:col-span-8">
            {PILOTO_VALIDACION.pasos.map((paso, idx) => (
              <TarjetaReactiva
                key={paso.titulo}
                as="li"
                brillo="rgba(11, 31, 160, 0.09)"
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: false, amount: 0.25 }}
                transition={{ duration: 0.35, delay: idx * 0.05, ease: EASE_OUT }}
                className="rounded-2xl border border-tinta/8 bg-fondo/70 p-5 transition-colors hover:border-marca/25 hover:bg-white"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="grid size-8 place-items-center rounded-full bg-marca font-display text-xs font-extrabold tabular-nums text-white">
                      {paso.numero}
                    </span>
                    <span className="rounded-full border border-tinta/10 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-niebla">
                      {paso.tag}
                    </span>
                  </div>
                  <h3 className="mt-3.5 font-display text-lg font-extrabold text-tinta">
                    {paso.titulo}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-niebla">{paso.texto}</p>
                </div>
              </TarjetaReactiva>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}

// ============================================================================
// COMPONENTE PRINCIPAL
// ============================================================================
const MAPA_SIMULADA_A_CARRIL = {
  'Auto-regularización sin llamada': 'Auto-regularización: sin llamada',
  'Fraccionamiento temprano': 'Alerta prioritaria: fraccionamiento temprano / llamada',
  'Recordatorio día 4': 'Preventiva: recordatorio día 4 / seguimiento',
  'Monitoreo pasivo GPS': 'Monitoreo pasivo GPS',
  'Prepagada al corte': 'Prepagada al corte',
  'Soporte técnico o taller': 'Alerta prioritaria: fraccionamiento temprano / llamada',
}

export default function Prevencion({ onAbrirCaso, onVerCelular, guiaMvp, onCerrarGuia }) {
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState('')
  const [reglaAplicada, setReglaAplicada] = useState(REGLA_BASE)
  const [abierto, setAbierto] = useState(false)
  const [filtroAccion, setFiltroAccion] = useState('todas')
  const [busqueda, setBusqueda] = useState('')
  const [pagina, setPagina] = useState(1)
  const [seccionActiva, setSeccionActiva] = useState('prevencion-distribucion')

  useEffect(() => {
    obtenerPrevencionCuotas()
      .then(setDatos)
      .catch((e) => setError(e.message || 'No se pudieron cargar las cuotas preventivas.'))
  }, [])

  useEffect(() => {
    const ids = PAGINA_PREVENCION.navegacion.map(([id]) => id)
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

  const esReglaBase =
    reglaAplicada.cupo === REGLA_BASE.cupo &&
    reglaAplicada.autoReg === REGLA_BASE.autoReg &&
    reglaAplicada.diasRecordatorio === REGLA_BASE.diasRecordatorio &&
    reglaAplicada.bateriaDias === REGLA_BASE.bateriaDias

  const { estadisticas, registros } = useMemo(() => {
    const baseEst = datos?.estadisticas
    const baseReg = datos?.registros ?? []
    if (!baseReg.length || esReglaBase) {
      return { estadisticas: baseEst, registros: baseReg }
    }
    const { cuotasClasificadas } = clasificarCuotasConRegla(baseReg, reglaAplicada)
    const regsActualizados = cuotasClasificadas.map((r) => ({
      ...r,
      accion_recomendada: MAPA_SIMULADA_A_CARRIL[r.accion_simulada] || r.accion_recomendada,
    }))
    const total = regsActualizados.length
    const conteo = new Map()
    for (const r of regsActualizados) {
      conteo.set(r.accion_recomendada, (conteo.get(r.accion_recomendada) ?? 0) + 1)
    }
    const por_accion = Array.from(conteo.entries()).map(([accion, cantidad]) => ({
      accion,
      cantidad,
      porcentaje: Number(((cantidad / total) * 100).toFixed(1)),
    }))
    const sinLlamada = conteo.get('Auto-regularización: sin llamada') ?? 0
    return {
      registros: regsActualizados,
      estadisticas: {
        ...baseEst,
        sin_llamada_pct: Number(((sinLlamada / total) * 100).toFixed(1)),
        por_accion,
      },
    }
  }, [datos, reglaAplicada, esReglaBase])

  const distribucion = useMemo(() => {
    const porAccion = estadisticas?.por_accion ?? []
    const mapa = new Map(porAccion.map((it) => [it.accion, it]))
    return CARRILES_ACCION.map((carril) => {
      const encontrado = mapa.get(carril.id)
      return {
        ...carril,
        cantidad: encontrado?.cantidad ?? 0,
        porcentaje: encontrado?.porcentaje ?? 0,
      }
    })
  }, [estadisticas])

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase()
    return registros.filter((r) => {
      if (filtroAccion !== 'todas') {
        const carril = MAPA_CARRIL[r.accion_recomendada]
        if (!carril || carril.filtroId !== filtroAccion) return false
      }
      if (!q) return true
      return (
        String(r.codigo_cliente).toLowerCase().includes(q) ||
        String(r.n_cuota).includes(q)
      )
    })
  }, [registros, filtroAccion, busqueda])

  function seleccionarCarrilDesdeDistribucion(carril) {
    setFiltroAccion((actual) => (actual === carril.filtroId ? 'todas' : carril.filtroId))
    setPagina(1)
    setAbierto(true)
    setTimeout(() => irASeccion('prevencion-explorador'), 80)
  }

  return (
    <div className="w-full">
      <HeroPrevencion
        estadisticas={estadisticas}
        seccionActiva={seccionActiva}
        onNavegar={irASeccion}
      />
      <BarraProgresoPrevencion seccionActiva={seccionActiva} onNavegar={irASeccion} />
      <SeccionDistribucion
        datos={datos}
        error={error}
        distribucion={distribucion}
        estadisticas={estadisticas}
        filtroAccion={filtroAccion}
        onFiltrarYExplorar={seleccionarCarrilDesdeDistribucion}
        guiaMvp={guiaMvp}
        onCerrarGuia={onCerrarGuia}
      />
      <SeccionProtocolo />
      <SeccionExplorador
        abierto={abierto}
        setAbierto={setAbierto}
        filtroAccion={filtroAccion}
        setFiltroAccion={setFiltroAccion}
        busqueda={busqueda}
        setBusqueda={setBusqueda}
        pagina={pagina}
        setPagina={setPagina}
        filtrados={filtrados}
        onAbrirCaso={onAbrirCaso}
        onVerCelular={onVerCelular}
      />
      <SeccionPiloto />
      <Simulador
        registros={datos?.registros ?? []}
        reglaAplicada={reglaAplicada}
        onAplicar={setReglaAplicada}
        onRestablecer={() => setReglaAplicada(REGLA_BASE)}
      />
    </div>
  )
}
