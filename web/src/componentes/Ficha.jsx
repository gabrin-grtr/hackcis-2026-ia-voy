import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  GitBranch,
  MessageSquare,
  ShieldAlert,
  Smartphone,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import { CUADRANTES, FocoTutorial, Nivel, Placa, claveAlerta, cuadranteDe, porcentaje } from './comunes.jsx'
import Mascota, { estadoPorCuadrante } from './Mascota.jsx'
import ControlSeguimiento from './Seguimiento.jsx'
import { ESTILOS_NIVEL_LIZZO, estadoConductor } from '../programa.js'
import {
  PROTOCOLO_RESUMEN,
  TEXTOS_FICHA,
  TONOS_ETAPA,
  construirDatosGraficaCuotas,
  construirTextoLizzoPlus,
  etiquetaAccionCorta,
  evaluarEtapaCaso,
  formatearFechaCorta,
  resumirDosCuotas,
  tonoPorAccion,
} from '../casos.js'
import { InteractiveHoverButton } from '@/components/ui/interactive-hover-button'

const EASE_OUT = [0.22, 1, 0.36, 1]

export function CabeceraCaso({ alerta, etapa, onVerPerfil }) {
  const tonoEtapa = TONOS_ETAPA[etapa.tono] ?? TONOS_ETAPA.azul

  return (
    <header className="overflow-hidden rounded-3xl border border-tinta/10 bg-white shadow-[0_18px_45px_-30px_rgba(7,15,63,.25)]">
      <div className="h-1.5 w-full bg-gradient-to-r from-[#070F3F] via-[#0B1FA0] to-[#F6B51E]" />
      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <Placa codigo={alerta.codigo_unidad} grande />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#E7EEFF] px-2.5 py-0.5 text-[11px] font-bold text-[#0B1FA0]">
                  {TEXTOS_FICHA.etiquetaUnidad}
                </span>
                {alerta.codigo_cliente && (
                  <span className="rounded-full bg-[#FEF6E7] px-2.5 py-0.5 text-[11px] font-bold tabular-nums text-[#B54708]">
                    {TEXTOS_FICHA.etiquetaCliente} {alerta.codigo_cliente}
                  </span>
                )}
              </div>
              <h2 className="mt-1.5 font-display text-xl font-extrabold tracking-[-0.04em] text-tinta sm:text-2xl">
                {etapa.titulo}
              </h2>
            </div>
          </div>

          <dl className="flex flex-wrap items-stretch gap-3">
            <div className="flex flex-col justify-between rounded-2xl border border-[#0B1FA0]/15 bg-[#E7EEFF]/75 px-4 py-2.5">
              <dt className="text-[11px] font-semibold text-[#0B1FA0]">{TEXTOS_FICHA.subtituloProbabilidad}</dt>
              <dd className="mt-1 font-display text-2xl font-extrabold leading-none tabular-nums text-[#070F3F] sm:text-3xl">
                {porcentaje(alerta.probabilidad_atraso)}
              </dd>
            </div>
            <div className="flex flex-col justify-between rounded-2xl border border-[#F6B51E]/35 bg-[#FEF6E7]/85 px-4 py-2.5">
              <dt className="text-[11px] font-semibold text-[#B54708]">{TEXTOS_FICHA.subtituloCuotaActiva}</dt>
              <dd className="mt-1 flex items-center gap-2">
                <span className="font-display text-xl font-extrabold tabular-nums text-[#070F3F]">
                  {alerta.num_cuota ?? '—'}
                </span>
                <Nivel nivel={alerta.nivel_riesgo} />
              </dd>
            </div>
            <div className="flex items-center">
              <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold ${tonoEtapa.etiqueta}`}>
                <span className={`size-2 rounded-full ${tonoEtapa.punto}`} />
                {etapa.paso} · {etapa.ventana}
              </span>
            </div>
          </dl>
        </div>

        {onVerPerfil && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-tinta/10 pt-4">
            <p className="inline-flex items-center gap-2 text-xs font-medium text-niebla">
              <span className="size-2 rounded-full bg-[#F6B51E]" />
              {etapa.canal}
            </p>
            <button
              type="button"
              onClick={onVerPerfil}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#0B1FA0] px-4 py-1.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#070F3F]"
            >
              <span>{TEXTOS_FICHA.botonPerfil}</span>
              <ArrowUpRight className="size-3.5" />
            </button>
          </div>
        )}
      </div>
    </header>
  )
}

function TarjetaCuota({ etiqueta, cuota, destacada = false, variante = 'azul' }) {
  if (!cuota) {
    return (
      <div className="flex min-h-[12rem] items-center justify-center rounded-2xl border border-dashed border-tinta/15 bg-fondo/80 p-4 text-center text-xs text-niebla">
        {TEXTOS_FICHA.sinVencimientoTramo}
      </div>
    )
  }

  const tono = TONOS_ETAPA[tonoPorAccion(cuota.accion_recomendada)] ?? TONOS_ETAPA.azul
  const probPct = Math.round(Number(cuota.probabilidad || 0) * 100)
  const autoPct = Math.round(Number(cuota.prob_autoregularizacion_3d || 0) * 100)
  const dias = Number(cuota.dias_atraso_esperados || 0).toFixed(1)

  const superficie = destacada
    ? 'border-[#D9480F]/30 bg-[#FFF1EB]/75'
    : variante === 'ambar'
      ? 'border-[#F6B51E]/40 bg-[#FEF6E7]/70'
      : 'border-[#0B1FA0]/18 bg-[#F4F7FF]/85'

  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: 0.18, ease: EASE_OUT }}
      className={`flex flex-col justify-between rounded-2xl border p-4 transition-colors ${superficie}`}
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-tinta/75">{etiqueta}</span>
          <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${tono.etiqueta}`}>
            <span className={`size-1.5 rounded-full ${tono.punto}`} />
            {TEXTOS_FICHA.etiquetaCuota} {cuota.n_cuota}
          </span>
        </div>

        <div className="mt-3 grid grid-cols-2 items-stretch gap-2">
          <div className="flex flex-col justify-between">
            <p className="text-[11px] text-niebla">{TEXTOS_FICHA.etiquetaProbabilidad}</p>
            <p className={`mt-1 font-display text-2xl font-extrabold leading-none tabular-nums ${tono.acento}`}>
              {probPct}%
            </p>
          </div>
          <div className="flex flex-col justify-between text-right">
            <p className="text-[11px] text-niebla">{TEXTOS_FICHA.etiquetaVencimiento}</p>
            <p className="mt-1 text-xs font-bold tabular-nums text-tinta">
              {formatearFechaCorta(cuota.fecha_esperada)}
            </p>
          </div>
        </div>
      </div>

      <div>
        <dl className="mt-3 grid grid-cols-2 items-stretch gap-2 border-t border-tinta/10 pt-3 text-xs">
          <div className="flex flex-col justify-between">
            <dt className="text-[11px] text-niebla">{TEXTOS_FICHA.etiquetaDias}</dt>
            <dd className="mt-0.5 font-display font-bold tabular-nums text-tinta">
              {dias} {TEXTOS_FICHA.sufijoDias}
            </dd>
          </div>
          <div className="flex flex-col justify-between">
            <dt className="text-[11px] text-niebla">{TEXTOS_FICHA.etiquetaAutoReg}</dt>
            <dd className="mt-0.5 font-display font-bold tabular-nums text-tinta">{autoPct}%</dd>
          </div>
        </dl>

        <div className="mt-3 border-t border-tinta/10 pt-2.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-niebla">{TEXTOS_FICHA.etiquetaAccion}</p>
          <p className="mt-0.5 text-xs font-semibold leading-snug text-tinta">
            {etiquetaAccionCorta(cuota.accion_recomendada)}
          </p>
        </div>
      </div>
    </motion.div>
  )
}

function GraficaEvolucionCuotas({ grafica }) {
  if (!grafica) return null
  const gradId = grafica.hayCascada ? 'grad-cascada' : 'grad-estable'

  return (
    <div className="mt-4 rounded-2xl border border-[#0B1FA0]/15 bg-[#F4F7FF]/80 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-tinta">{TEXTOS_FICHA.tituloGraficaCuotas}</p>
          <p className="text-[11px] text-niebla">
            {grafica.hayCascada ? TEXTOS_FICHA.subtituloGraficaCascada : TEXTOS_FICHA.subtituloGraficaEstable}
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-[11px] font-bold tabular-nums ${
            grafica.hayCascada
              ? 'bg-[#D9480F] text-white'
              : grafica.deltaPts <= 0
                ? 'bg-[#ECFDF3] text-[#067647]'
                : 'bg-[#0B1FA0] text-white'
          }`}
        >
          {grafica.deltaPts > 0 ? `+${grafica.deltaPts}` : grafica.deltaPts} {TEXTOS_FICHA.etiquetaDeltaPositivo}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${grafica.ancho} ${grafica.alto}`}
        className="mt-2 w-full overflow-visible"
        role="img"
        aria-label={TEXTOS_FICHA.tituloGraficaCuotas}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={grafica.colorLinea} stopOpacity="0.28" />
            <stop offset="100%" stopColor={grafica.colorLinea} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {[0, 50, 100].map((nivel) => {
          const y = grafica.padTop + ((100 - nivel) / 100) * (grafica.alto - grafica.padTop - grafica.padBottom)
          return (
            <line
              key={nivel}
              x1={grafica.padX - 16}
              x2={grafica.ancho - grafica.padX + 16}
              y1={y}
              y2={y}
              stroke="#070F3F"
              strokeOpacity="0.1"
              strokeDasharray="3 3"
            />
          )
        })}

        <motion.path
          d={grafica.rutaArea}
          fill={`url(#${gradId})`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.45, ease: EASE_OUT }}
        />

        <motion.path
          d={grafica.rutaCurva}
          fill="none"
          stroke={grafica.colorLinea}
          strokeWidth="3.2"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.65, ease: EASE_OUT }}
        />

        <g>
          <circle cx={grafica.x1} cy={grafica.y1} r="5.5" fill="#FFFFFF" stroke="#0B1FA0" strokeWidth="2.8" />
          <text
            x={grafica.x1}
            y={grafica.y1 - 11}
            textAnchor="middle"
            className="fill-tinta font-display text-[11px] font-bold tabular-nums"
          >
            {grafica.p1}%
          </text>
          <text
            x={grafica.x1}
            y={grafica.alto - 6}
            textAnchor="middle"
            className="fill-niebla text-[10px] font-semibold"
          >
            {grafica.etiqueta1}
          </text>
        </g>

        <g>
          <circle
            cx={grafica.x2}
            cy={grafica.y2}
            r="6.5"
            fill="#F6B51E"
            stroke={grafica.colorLinea}
            strokeWidth="2.8"
          />
          <text
            x={grafica.x2}
            y={grafica.y2 - 12}
            textAnchor="middle"
            className="font-display text-[11px] font-bold tabular-nums"
            fill={grafica.colorLinea}
          >
            {grafica.p2}%
          </text>
          <text
            x={grafica.x2}
            y={grafica.alto - 6}
            textAnchor="middle"
            className="fill-tinta text-[10px] font-bold"
          >
            {grafica.etiqueta2}
          </text>
        </g>
      </svg>
    </div>
  )
}

export function ComparativaDosCuotas({ comparativa, cuotasCliente }) {
  const grafica = useMemo(() => construirDatosGraficaCuotas(comparativa), [comparativa])

  return (
    <section className="overflow-hidden rounded-3xl border border-tinta/10 bg-white shadow-[0_18px_45px_-30px_rgba(7,15,63,.25)]">
      <div className="h-1.5 w-full bg-gradient-to-r from-[#0B1FA0] via-[#85C8FF] to-[#F6B51E]" />
      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF6E7] px-3 py-0.5 text-[11px] font-bold text-[#B54708]">
              <CalendarClock className="size-3.5 text-[#F6B51E]" />
              {TEXTOS_FICHA.subtituloCuotas}
            </span>
            <h3 className="mt-2 font-display text-xl font-bold tracking-[-0.04em] text-tinta">
              {TEXTOS_FICHA.tituloCuotas}
            </h3>
          </div>
          {comparativa.hayCascada && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF1EB] px-3 py-1 text-[11px] font-bold text-[#D9480F]">
              <TrendingUp className="size-3.5" />
              +{Math.round(Math.max(0, comparativa.deltaProb) * 100)} {TEXTOS_FICHA.etiquetaDeltaPositivo}
            </span>
          )}
        </div>

        {comparativa.hayCascada && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-4 rounded-2xl border border-[#D9480F]/25 bg-[#FFF1EB] px-4 py-3 text-xs text-[#D9480F]"
          >
            <p className="font-bold">{TEXTOS_FICHA.cascadaTitulo}</p>
            <p className="mt-0.5 leading-relaxed text-tinta/85">{TEXTOS_FICHA.cascadaTexto}</p>
          </motion.div>
        )}

        {cuotasCliente.length > 0 ? (
          <>
            <GraficaEvolucionCuotas grafica={grafica} />
            <div className="mt-4 grid items-stretch gap-3 sm:grid-cols-2">
              <TarjetaCuota etiqueta={TEXTOS_FICHA.semana1Etiqueta} cuota={comparativa.cuota1} variante="azul" />
              <TarjetaCuota
                etiqueta={TEXTOS_FICHA.semana2Etiqueta}
                cuota={comparativa.cuota2}
                destacada={comparativa.hayCascada}
                variante="ambar"
              />
            </div>
          </>
        ) : (
          <p className="mt-4 rounded-2xl bg-fondo/80 px-4 py-3 text-xs text-niebla">
            {TEXTOS_FICHA.sinCuotasVentana}
          </p>
        )}
      </div>
    </section>
  )
}

function MatrizCuadrantes({ activo }) {
  const celda = (clave) => {
    const esActivo = activo === clave
    return (
      <div
        className={`flex items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 text-xs leading-snug transition-colors ${
          esActivo
            ? 'border-[#070F3F] bg-[#070F3F] font-semibold text-white shadow-sm'
            : 'border-tinta/8 bg-fondo/80 text-niebla'
        }`}
      >
        <span>{CUADRANTES[clave].titulo}</span>
        {esActivo && <span className="size-2 shrink-0 rounded-full bg-[#F6B51E]" />}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-[auto_1fr_1fr] items-stretch gap-2 text-xs">
      <span />
      <span className="px-1 font-medium text-niebla">{TEXTOS_FICHA.ejePagaTiempo}</span>
      <span className="px-1 font-medium text-niebla">{TEXTOS_FICHA.ejeVieneAtrasando}</span>
      <span className="self-center pr-2 font-medium text-niebla">{TEXTOS_FICHA.ejeBajoActividad}</span>
      {celda('costando')}
      {celda('crisis')}
      <span className="self-center pr-2 font-medium text-niebla">{TEXTOS_FICHA.ejeTrabajaNormal}</span>
      {celda('leve')}
      {celda('prioriza')}
    </div>
  )
}

export function DiagnosticoOperativo({ alerta }) {
  const otros = String(alerta.otros_motivos || '').split(' | ').filter(Boolean)
  const medidas = String(alerta.medidas_preventivas || '').split(' | ').filter(Boolean)

  return (
    <section className="overflow-hidden rounded-3xl border border-tinta/10 bg-white shadow-[0_18px_45px_-30px_rgba(7,15,63,.25)]">
      <div className="h-1.5 w-full bg-gradient-to-r from-[#070F3F] via-[#0B1FA0] to-[#85C8FF]" />
      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E7EEFF] px-3 py-0.5 text-[11px] font-bold text-[#0B1FA0]">
              <ShieldAlert className="size-3.5" />
              {TEXTOS_FICHA.subtituloDiagnostico}
            </span>
            <h3 className="mt-2 font-display text-xl font-bold tracking-[-0.04em] text-tinta">
              {TEXTOS_FICHA.tituloDiagnostico}
            </h3>
          </div>
        </div>

        <div className="mt-5">
          <p className="mb-2.5 text-xs font-bold text-tinta">{TEXTOS_FICHA.tituloCuadrante}</p>
          <MatrizCuadrantes activo={cuadranteDe(alerta)} />
        </div>

        <div className="mt-6">
          <p className="mb-2.5 text-xs font-bold text-tinta">{TEXTOS_FICHA.tituloMotivos}</p>
          <div className="grid gap-2.5">
            {alerta.motivo_principal && (
              <div className="rounded-2xl border border-[#0B1FA0]/20 bg-[#E7EEFF]/75 p-4">
                <span className="inline-block rounded-full bg-[#0B1FA0] px-2.5 py-0.5 text-[10px] font-bold text-white">
                  {TEXTOS_FICHA.etiquetaMotivoPrincipal}
                </span>
                <p className="mt-1.5 text-sm leading-relaxed text-tinta">{alerta.motivo_principal}</p>
              </div>
            )}
            {otros.map((m) => (
              <div key={m} className="rounded-2xl border border-[#F6B51E]/25 bg-[#FEF6E7]/65 p-3.5">
                <span className="inline-block rounded-full bg-[#FEF6E7] px-2.5 py-0.5 text-[10px] font-bold text-[#B54708]">
                  {TEXTOS_FICHA.etiquetaMotivoSecundario}
                </span>
                <p className="mt-1.5 text-sm leading-relaxed text-tinta/85">{m}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6">
          <p className="mb-2.5 text-xs font-bold text-tinta">{TEXTOS_FICHA.tituloDetallesOperativos}</p>
          <dl className="grid items-stretch gap-2.5 sm:grid-cols-2">
            <div className="flex flex-col justify-between rounded-2xl border border-[#0B1FA0]/15 bg-[#F4F7FF] px-3.5 py-3 sm:col-span-2">
              <dt className="text-[11px] font-semibold text-[#0B1FA0]">{TEXTOS_FICHA.etiquetaAccionOperativa}</dt>
              <dd className="mt-1 text-sm font-semibold text-tinta">{alerta.accion_recomendada}</dd>
            </div>
            <div className="flex flex-col justify-between rounded-2xl bg-fondo/80 px-3.5 py-3">
              <dt className="text-[11px] font-medium text-niebla">{TEXTOS_FICHA.etiquetaCanal}</dt>
              <dd className="mt-1 text-sm font-semibold text-tinta">{alerta.canal}</dd>
            </div>
            <div className="flex flex-col justify-between rounded-2xl bg-fondo/80 px-3.5 py-3">
              <dt className="text-[11px] font-medium text-niebla">{TEXTOS_FICHA.etiquetaResponsable}</dt>
              <dd className="mt-1 text-sm font-semibold text-tinta">{alerta.responsable}</dd>
            </div>
            <div className="flex flex-col justify-between rounded-2xl bg-fondo/80 px-3.5 py-3">
              <dt className="text-[11px] font-medium text-niebla">{TEXTOS_FICHA.etiquetaMomento}</dt>
              <dd className="mt-1 text-sm font-semibold text-tinta">
                {alerta.momento_contacto || TEXTOS_FICHA.valorSinContacto}
              </dd>
            </div>
            <div className="flex flex-col justify-between rounded-2xl bg-fondo/80 px-3.5 py-3">
              <dt className="text-[11px] font-medium text-niebla">{TEXTOS_FICHA.etiquetaRevision}</dt>
              <dd className="mt-1 text-sm font-semibold text-tinta">
                {alerta.requiere_revision_humana ? TEXTOS_FICHA.valorRevisionSi : TEXTOS_FICHA.valorRevisionNo}
              </dd>
            </div>
          </dl>
        </div>

        {medidas.length > 0 && (
          <div className="mt-6">
            <p className="mb-2.5 text-xs font-bold text-tinta">{TEXTOS_FICHA.tituloMedidas}</p>
            <ul className="space-y-2">
              {medidas.map((m) => (
                <li
                  key={m}
                  className="flex items-start gap-2.5 rounded-2xl border border-[#067647]/15 bg-[#ECFDF3]/60 px-3.5 py-2.5 text-sm leading-snug text-tinta"
                >
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#067647]" />
                  <span>{m}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  )
}

export function PanelGuionYSeguimiento({
  alerta,
  etapa,
  aprobado,
  onAprobar,
  acuerdo,
  onVerCelular,
  caso,
  onCambiarSeguimiento,
  onVerPerfil,
  guionSugerido,
  guiaMvp,
  onCerrarGuia,
}) {
  const tonoEtapa = TONOS_ETAPA[etapa.tono] ?? TONOS_ETAPA.azul
  const pg = estadoConductor(alerta)
  const lizzo = useMemo(() => construirTextoLizzoPlus(pg), [pg])
  const [mensaje, setMensaje] = useState('')

  useEffect(() => {
    setMensaje(aprobado ?? guionSugerido)
  }, [alerta, aprobado, guionSugerido])

  const tieneMensaje = Boolean(guionSugerido)

  return (
    <div className="space-y-6">
      <FocoTutorial
        id="ficha-gestion"
        activo={guiaMvp?.ancla === 'ficha-gestion'}
        texto={guiaMvp?.guia}
        onCerrar={onCerrarGuia}
      >
        <section className="overflow-hidden rounded-3xl border border-tinta/10 bg-white shadow-[0_18px_45px_-30px_rgba(7,15,63,.25)]">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#F6B51E] via-[#0B1FA0] to-[#070F3F]" />
        <div className="p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF6E7] px-3 py-0.5 text-[11px] font-bold text-[#B54708]">
                <GitBranch className="size-3.5 text-[#F6B51E]" />
                {TEXTOS_FICHA.subtituloPanelAccion}
              </span>
              <h3 className="mt-2 font-display text-xl font-bold tracking-[-0.04em] text-tinta">
                {TEXTOS_FICHA.tituloPanelAccion}
              </h3>
            </div>
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${tonoEtapa.etiqueta}`}>
              <Sparkles className="size-3" />
              {etapa.paso}
            </span>
          </div>

          {/* Campo de protocolo en 4 etapas y sugerencia de Compa */}
          <FocoTutorial
            id="ficha-protocolo"
            activo={guiaMvp?.ancla === 'ficha-protocolo'}
            texto={guiaMvp?.guia}
            onCerrar={onCerrarGuia}
            className="mt-4"
          >
            {/* Selector visual de las 4 etapas del protocolo */}
            <div className="grid grid-cols-2 gap-2">
              {PROTOCOLO_RESUMEN.map((paso) => {
                const activo = paso.id === etapa.id
                return (
                  <div
                    key={paso.id}
                    className={`flex flex-col justify-between rounded-2xl border px-3 py-2.5 text-xs transition-colors ${
                      activo
                        ? `${tonoEtapa.fondo} ${tonoEtapa.borde} font-bold ${tonoEtapa.acento} shadow-xs`
                        : 'border-tinta/8 bg-fondo/80 text-niebla'
                    }`}
                  >
                    <span className="text-[10px] font-semibold opacity-80">{paso.ventana}</span>
                    <span className="mt-0.5 leading-snug">{paso.titulo}</span>
                  </div>
                )
              })}
            </div>

            {/* Consejo de Compa */}
            <div className={`mt-4 rounded-2xl border p-4 ${tonoEtapa.fondo} ${tonoEtapa.borde}`}>
              <div className="flex items-center gap-3">
                <Mascota
                  estado={aprobado ? 'emocionado' : estadoPorCuadrante(cuadranteDe(alerta))}
                  tamano={48}
                  className="shrink-0"
                />
                <div>
                  <p className={`text-sm font-bold ${tonoEtapa.acento}`}>{etapa.titulo}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-tinta/85">
                    {aprobado ? TEXTOS_FICHA.mensajeAprobadoConsejo : etapa.consejo}
                  </p>
                </div>
              </div>
            </div>
          </FocoTutorial>

          {/* Estado en Lizzo+ estilizado según el nivel (blanco si no tiene nivel) */}
          {lizzo && (() => {
            const est = ESTILOS_NIVEL_LIZZO[lizzo.nivelNumero] ?? ESTILOS_NIVEL_LIZZO[0]
            return (
              <div className={`relative mt-4 overflow-hidden rounded-2xl p-4 ${est.caja}`}>
                {est.brillo && (
                  <div
                    aria-hidden
                    className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,rgba(255,255,255,0)_18%,rgba(255,255,255,0.34)_46%,rgba(255,255,255,0.08)_54%,rgba(255,255,255,0)_78%)]"
                  />
                )}
                <div className="relative flex items-center justify-between gap-2">
                  <span className={`text-xs font-bold uppercase tracking-wider ${est.titulo}`}>
                    {TEXTOS_FICHA.etiquetaLizzo}
                  </span>
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${est.pildora}`}>
                    {lizzo.nivelNombre}
                  </span>
                </div>
                <p className={`relative mt-2 text-xs leading-relaxed ${est.detalle}`}>{lizzo.resumen}</p>
                {lizzo.detalle && (
                  <p className={`relative mt-1 text-xs leading-relaxed ${est.detalle}`}>{lizzo.detalle}</p>
                )}
              </div>
            )
          })()}

          {/* Borrador editable para WhatsApp */}
          {tieneMensaje ? (
            <div className="mt-5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="mensaje" className="inline-flex items-center gap-1.5 text-xs font-bold text-tinta">
                  <MessageSquare className="size-3.5 text-[#0B1FA0]" />
                  {TEXTOS_FICHA.tituloMensaje}
                </label>
                <span className="text-[11px] text-niebla">{TEXTOS_FICHA.pieBorrador}</span>
              </div>
              <div className="mt-2 rounded-2xl border border-[#0B1FA0]/20 bg-[#F4F7FF] p-3.5 text-tinta">
                <textarea
                  id="mensaje"
                  value={mensaje}
                  onChange={(e) => setMensaje(e.target.value)}
                  disabled={Boolean(aprobado)}
                  rows={4}
                  className="w-full resize-none bg-transparent text-sm leading-relaxed outline-none disabled:opacity-80"
                />
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2.5">
                <AnimatePresence mode="wait">
                  {aprobado ? (
                    <motion.p
                      key="ok"
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="inline-flex items-center gap-2 rounded-full bg-[#ECFDF3] px-4 py-2 text-xs font-bold text-[#067647]"
                    >
                      <CheckCircle2 className="size-4" />
                      {TEXTOS_FICHA.mensajeAprobado}
                    </motion.p>
                  ) : (
                    <motion.div key="btn">
                      <InteractiveHoverButton onClick={() => onAprobar(mensaje)} className="w-auto px-5 py-2 text-xs font-bold">
                        {TEXTOS_FICHA.botonAprobar}
                      </InteractiveHoverButton>
                    </motion.div>
                  )}
                </AnimatePresence>

                <button
                  type="button"
                  onClick={onVerCelular}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#0B1FA0]/20 bg-[#E7EEFF]/70 px-4 py-2 text-xs font-bold text-[#0B1FA0] transition-colors hover:bg-[#0B1FA0] hover:text-white"
                >
                  <Smartphone className="size-3.5" />
                  {TEXTOS_FICHA.botonCelular}
                </button>
              </div>
            </div>
          ) : (
            <p className="mt-5 rounded-2xl bg-fondo/80 p-4 text-xs leading-relaxed text-niebla">
              {TEXTOS_FICHA.sinMensajeAuto}
            </p>
          )}

          {acuerdo && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 rounded-2xl border border-[#067647]/20 bg-[#ECFDF3] p-4"
            >
              <p className="text-[11px] font-bold text-[#067647]">{TEXTOS_FICHA.respuestaConductor}</p>
              <p className="mt-1 text-sm font-semibold text-tinta">{acuerdo}</p>
              <p className="mt-1 text-xs text-niebla">{TEXTOS_FICHA.pendienteConfirmacion}</p>
            </motion.div>
          )}

          {onVerPerfil && (
            <div className="mt-5 border-t border-tinta/10 pt-4">
              <InteractiveHoverButton onClick={onVerPerfil} className="w-full px-4 py-2.5 text-xs font-bold">
                <span className="inline-flex items-center gap-1.5">
                  {TEXTOS_FICHA.botonPerfil}
                  <ArrowUpRight className="size-4" />
                </span>
              </InteractiveHoverButton>
            </div>
          )}
        </div>
      </section>
      </FocoTutorial>

      <section className="overflow-hidden rounded-3xl border border-tinta/10 bg-white shadow-[0_18px_45px_-30px_rgba(7,15,63,.25)]">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#0B1FA0] to-[#F6B51E]" />
        <div className="p-5 sm:p-6">
          <ControlSeguimiento caso={caso} onCambiar={onCambiarSeguimiento} />
        </div>
      </section>
    </div>
  )
}

export default function Ficha({
  alerta,
  cuotasCliente = [],
  aprobado,
  onAprobar,
  acuerdo,
  onVerCelular,
  caso,
  onCambiarSeguimiento,
  onVerPerfil,
  guiaMvp,
  onCerrarGuia,
}) {
  const etapa = useMemo(() => evaluarEtapaCaso(alerta, cuotasCliente), [alerta, cuotasCliente])
  const comparativa = useMemo(() => resumirDosCuotas(cuotasCliente), [cuotasCliente])

  const guionSugerido = useMemo(() => {
    if (!alerta) return ''
    return cuotasCliente.length > 0 ? etapa.guion : alerta.mensaje_conductor || etapa.guion
  }, [alerta, cuotasCliente.length, etapa.guion])

  if (!alerta) {
    return (
      <aside className="flex min-h-[24rem] items-center justify-center rounded-3xl border border-tinta/10 bg-white p-8 text-center text-sm text-niebla shadow-[0_18px_45px_-30px_rgba(7,15,63,.25)]">
        {TEXTOS_FICHA.vacia}
      </aside>
    )
  }

  return (
    <AnimatePresence initial={false} mode="wait">
      <motion.div
        key={claveAlerta(alerta)}
        initial={{ opacity: 0.45, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0.45, y: -4 }}
        transition={{ duration: 0.2, ease: EASE_OUT }}
        className="space-y-6"
        aria-live="polite"
      >
        <CabeceraCaso alerta={alerta} etapa={etapa} onVerPerfil={onVerPerfil} />

        <div className="grid items-start gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <FocoTutorial
              id="ficha-comparativa-cuotas"
              activo={guiaMvp?.ancla === 'ficha-comparativa-cuotas'}
              texto={guiaMvp?.guia}
              onCerrar={onCerrarGuia}
            >
              <ComparativaDosCuotas comparativa={comparativa} cuotasCliente={cuotasCliente} />
            </FocoTutorial>
            <DiagnosticoOperativo alerta={alerta} />
          </div>

          <div className="lg:col-span-5">
            <PanelGuionYSeguimiento
              alerta={alerta}
              etapa={etapa}
              aprobado={aprobado}
              onAprobar={onAprobar}
              acuerdo={acuerdo}
              onVerCelular={onVerCelular}
              caso={caso}
              onCambiarSeguimiento={onCambiarSeguimiento}
              onVerPerfil={onVerPerfil}
              guionSugerido={guionSugerido}
              guiaMvp={guiaMvp}
              onCerrarGuia={onCerrarGuia}
            />
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  )
}
