import { useEffect, useMemo, useState } from 'react'
import { motion } from 'motion/react'
import { CalendarClock, X } from 'lucide-react'
import { obtenerPerfil } from '../api.js'
import { Nivel, Placa, cuadranteDe, porcentaje } from './comunes.jsx'
import ControlSeguimiento from './Seguimiento.jsx'
import Mascota, { estadoPorCuadrante } from './Mascota.jsx'
import {
  TEXTOS_PERFIL,
  TONOS_ETAPA,
  etiquetaAccionCorta,
  formatearFechaCorta,
  resumirDosCuotas,
  tonoPorAccion,
} from '../casos.js'

const EASE_OUT = [0.22, 1, 0.36, 1]

const promedio = (xs) => {
  const v = xs.filter((x) => x != null)
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null
}

function Bloque({ titulo, detalle, children, className = '' }) {
  return (
    <section
      className={`min-w-0 overflow-hidden rounded-3xl border border-tinta/10 bg-white shadow-[0_18px_45px_-30px_rgba(7,15,63,.25)] ${className}`}
    >
      <div className="h-1 w-full bg-gradient-to-r from-[#0B1FA0] via-[#85C8FF] to-[#F6B51E]" />
      <div className="p-5 sm:p-6">
        <h3 className="font-display text-lg font-bold tracking-[-0.04em] text-tinta">{titulo}</h3>
        {detalle && <p className="mt-0.5 text-sm text-niebla">{detalle}</p>}
        <div className="mt-4 min-w-0">{children}</div>
      </div>
    </section>
  )
}

function KmDiarios({ serie }) {
  const [encima, setEncima] = useState(null)
  const ancho = 640
  const alto = 180
  const maximo = Math.max(1, ...serie.map((d) => d.km ?? 0))
  const paso = ancho / serie.length
  const antes = promedio(serie.slice(0, -7).map((d) => d.km))
  const ultima = promedio(serie.slice(-7).map((d) => d.km))
  const yPromedio = antes != null ? alto - (antes / maximo) * (alto - 16) : null
  const cambio = antes && ultima != null ? ultima / antes - 1 : null
  const t = TEXTOS_PERFIL.bloqueActividad

  return (
    <>
      {cambio != null && (
        <p className="mb-3 text-sm text-tinta">
          {t.resumenInicio}{' '}
          <b className="font-display tabular-nums">
            {Math.round(ultima)} {t.unidadKmDia}
          </b>{' '}
          {t.resumenAntes}{' '}
          <b className="font-display tabular-nums">
            {Math.round(antes)} {t.unidadKm}
          </b>
          .{' '}
          <span
            className={
              cambio < -0.15
                ? 'font-semibold text-[#B42318]'
                : cambio > 0.15
                  ? 'font-semibold text-[#D9480F]'
                  : 'font-semibold text-[#067647]'
            }
          >
            {cambio < -0.15
              ? `${t.bajoPrefix} ${Math.round(-cambio * 100)}%.`
              : cambio > 0.15
                ? `${t.subioPrefix} ${Math.round(cambio * 100)}%.`
                : t.ritmoEstable}
          </span>
        </p>
      )}
      <svg viewBox={`0 0 ${ancho} ${alto + 22}`} className="w-full" role="img" aria-label={t.ariaGrafica}>
        <defs>
          <pattern id="sinSenal" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="6" stroke="#C9D1DC" strokeWidth="2" />
          </pattern>
        </defs>
        <rect x={ancho - paso * 7} y="0" width={paso * 7} height={alto} fill="rgba(11,31,160,.05)" />
        <text x={ancho - paso * 7 + 4} y="12" className="fill-[#0B1FA0] text-[10px] font-medium">
          {t.etiquetaUltimos7}
        </text>
        {serie.map((d, i) => {
          const x = i * paso + 2
          if (d.sin_senal) {
            return <rect key={d.dia} x={x} y={alto - 40} width={paso - 4} height={40} fill="url(#sinSenal)" rx="2" />
          }
          const h = ((d.km ?? 0) / maximo) * (alto - 16)
          const reciente = i >= serie.length - 7
          return (
            <motion.rect
              key={d.dia}
              x={x}
              width={paso - 4}
              rx="2"
              initial={{ y: alto, height: 0 }}
              animate={{ y: alto - h, height: h }}
              transition={{ delay: i * 0.015, duration: 0.4, ease: EASE_OUT }}
              fill={reciente ? '#0B1FA0' : '#B8C3D9'}
              onMouseEnter={() => setEncima({ ...d, x: x + paso / 2 })}
              onMouseLeave={() => setEncima(null)}
            />
          )
        })}
        {yPromedio != null && (
          <g>
            <line x1="0" x2={ancho} y1={yPromedio} y2={yPromedio} stroke="#070F3F" strokeDasharray="5 5" opacity=".6" />
            <text x="4" y={yPromedio - 5} className="fill-tinta text-[10px]">
              {t.etiquetaPromedioPrevio}
            </text>
          </g>
        )}
        <text x="0" y={alto + 16} className="fill-niebla text-[10px]">
          {serie[0]?.dia}
        </text>
        <text x={ancho} y={alto + 16} textAnchor="end" className="fill-niebla text-[10px]">
          {serie.at(-1)?.dia}
        </text>
        {encima && (
          <g pointerEvents="none">
            <rect x={Math.min(encima.x - 50, ancho - 104)} y="18" width="104" height="36" rx="6" fill="#070F3F" stroke="#070F3F" />
            <text x={Math.min(encima.x - 42, ancho - 96)} y="33" className="fill-white text-[10px] font-semibold">
              {encima.dia}
            </text>
            <text x={Math.min(encima.x - 42, ancho - 96)} y="47" className="fill-[#C9D1DC] text-[10px]">
              {Math.round(encima.km)} {t.unidadKm} · {encima.viajes ?? '–'} {t.sufijoViajes}
            </text>
          </g>
        )}
      </svg>
      {serie.some((d) => d.sin_senal) && (
        <p className="mt-2 text-xs text-niebla">{t.notaSinSenal}</p>
      )}
    </>
  )
}

function Comparacion({ items }) {
  const t = TEXTOS_PERFIL.bloqueComparacion
  return (
    <ul className="min-w-0 space-y-3.5">
      {items.map((c) => {
        const pct = Math.round(c.peor_que * 100)
        const color = pct >= 80 ? '#B42318' : pct >= 60 ? '#D9480F' : '#067647'
        return (
          <li key={c.senal} className="min-w-0 rounded-2xl bg-fondo/80 p-3">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-sm">
              <span className="min-w-0 font-medium text-tinta">{c.senal}</span>
              <span className="text-xs tabular-nums text-niebla">
                <b className="text-sm text-tinta">{c.valor}</b> · {t.etiquetaFlota} {c.mediana_flota}
              </span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-white">
              <motion.div
                className="h-full rounded-full"
                style={{ background: color }}
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 0.7, ease: EASE_OUT }}
              />
            </div>
            <p className="mt-1.5 text-xs font-medium tabular-nums" style={{ color }}>
              {t.peorQueInicio} {pct}% {t.peorQueFin}
            </p>
          </li>
        )
      })}
    </ul>
  )
}

function Historial({ semanas = [] }) {
  const t = TEXTOS_PERFIL.bloqueHistorial
  if (!semanas.length) {
    return <p className="text-sm text-niebla">No hay historial semanal disponible para esta unidad.</p>
  }
  return (
    <ol className="flex gap-2.5 overflow-x-auto pb-1">
      {semanas.map((s) => (
        <li
          key={`${s.semana}-${s.fecha || ''}`}
          className="flex min-w-[6.75rem] flex-1 flex-col justify-between rounded-2xl border border-tinta/10 bg-fondo/80 p-3 text-center"
        >
          <div>
            <p className="text-xs font-semibold text-tinta">
              {t.etiquetaSemana} {s.semana}
            </p>
            {s.fecha && <p className="text-[10px] text-niebla">{s.fecha}</p>}
            <p className="mt-1.5 font-display text-xl font-bold tabular-nums text-tinta">
              {s.probabilidad != null ? porcentaje(s.probabilidad) : s.ritmo != null ? porcentaje(s.ritmo) : '–'}
            </p>
            <p className="text-[11px] text-niebla">
              {s.probabilidad != null ? t.etiquetaRiesgo : 'Ritmo GPS'}
            </p>
            {s.probabilidad != null && s.ritmo != null && (
              <p className="mt-1 text-[11px] font-medium tabular-nums text-niebla">
                Ritmo {porcentaje(s.ritmo)}
              </p>
            )}
          </div>
          <p
            className={`mt-2 rounded-full px-2 py-0.5 text-xs font-semibold ${
              s.atraso == null
                ? 'bg-white text-niebla'
                : s.atraso
                  ? 'bg-[#FFF1EB] text-[#D9480F]'
                  : 'bg-[#ECFDF3] text-[#067647]'
            }`}
          >
            {s.atraso == null ? t.estadoGestion : s.atraso ? t.estadoAtraso : t.estadoAlDia}
          </p>
        </li>
      ))}
    </ol>
  )
}

function CuandoTrabaja({ turnos, porDia }) {
  const totalTurnos = Object.values(turnos).reduce((a, b) => a + b, 0) || 1
  const colores = { 'Mañana': '#0B1FA0', Tarde: '#4E5672', Madrugada: '#070F3F' }
  const maxKm = Math.max(1, ...porDia.map((d) => d.km))
  const mejor = porDia.reduce((a, b) => (b.km > (a?.km ?? -1) ? b : a), null)
  const t = TEXTOS_PERFIL.bloqueHorarios

  return (
    <>
      <div className="flex h-4 overflow-hidden rounded-full bg-fondo/80 p-0.5">
        {Object.entries(turnos).map(([turno, v]) => (
          <div
            key={turno}
            className="h-full first:rounded-l-full last:rounded-r-full"
            style={{ width: `${(v / totalTurnos) * 100}%`, background: colores[turno] }}
            title={`${turno} ${Math.round((v / totalTurnos) * 100)}%`}
          />
        ))}
      </div>
      <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs tabular-nums text-niebla">
        {Object.entries(turnos).map(([turno, v]) => (
          <span key={turno} className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full" style={{ background: colores[turno] }} />
            {turno} {Math.round((v / totalTurnos) * 100)}%
          </span>
        ))}
      </div>
      {porDia.length > 0 && (
        <>
          <div className="mt-5 flex h-24 items-end gap-1.5">
            {porDia.map((d) => (
              <div key={d.dia} className="flex flex-1 flex-col items-center gap-1">
                <motion.div
                  className={`w-full rounded-t-md ${d.dia === mejor?.dia ? 'bg-[#0B1FA0]' : 'bg-tinta/15'}`}
                  initial={{ height: 0 }}
                  animate={{ height: `${(d.km / maxKm) * 80}px` }}
                  transition={{ duration: 0.5, ease: EASE_OUT }}
                />
                <span className="text-[11px] font-medium text-niebla">{d.dia}</span>
              </div>
            ))}
          </div>
          {mejor && (
            <p className="mt-2.5 text-xs text-niebla">
              {t.mejorDiaInicio} <b className="text-[#0B1FA0]">{mejor.dia}</b>, {t.mejorDiaFin}
            </p>
          )}
        </>
      )}
    </>
  )
}

export default function PerfilVehiculo({ alerta, cuotasCliente = [], enLinea, caso, onCambiarSeguimiento, onCerrar }) {
  const [perfil, setPerfil] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (alerta?.esSintetica) {
      setPerfil(null)
      setError('')
      return
    }
    let vigente = true
    setPerfil(null)
    setError('')
    obtenerPerfil(alerta.codigo_unidad, enLinea)
      .then((p) => vigente && setPerfil(p))
      .catch((e) => vigente && setError(e.message))
    return () => {
      vigente = false
    }
  }, [alerta.codigo_unidad, alerta?.esSintetica, enLinea])

  useEffect(() => {
    const alPresionar = (e) => e.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', alPresionar)
    return () => window.removeEventListener('keydown', alPresionar)
  }, [onCerrar])

  const motivos = useMemo(
    () => [alerta.motivo_principal, ...String(alerta.otros_motivos || '').split(' | ')].filter(Boolean),
    [alerta],
  )
  const comparativa = useMemo(() => resumirDosCuotas(cuotasCliente), [cuotasCliente])

  return (
    <motion.div
      className="fixed inset-0 z-[60] flex justify-end bg-[#070F3F]/45 backdrop-blur-xs"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { duration: 0.25 } }}
      exit={{ opacity: 0, transition: { duration: 0.2 } }}
      onClick={onCerrar}
    >
      <motion.aside
        role="dialog"
        aria-modal="true"
        aria-label={alerta.codigo_unidad}
        initial={{ transform: 'translateX(100%)' }}
        animate={{ transform: 'translateX(0%)', transition: { duration: 0.38, ease: [0.32, 0.72, 0, 1] } }}
        exit={{ transform: 'translateX(100%)', transition: { duration: 0.24, ease: [0.32, 0.72, 0, 1] } }}
        onClick={(e) => e.stopPropagation()}
        className="barra-scroll h-full w-full max-w-5xl overflow-x-hidden overflow-y-auto border-l border-tinta/10 bg-fondo p-5 shadow-2xl sm:rounded-l-3xl sm:p-8"
      >
        <header className="banda flex flex-wrap items-center gap-4 rounded-3xl p-5 text-white shadow-[0_24px_55px_-30px_rgba(7,15,63,.55)]">
          <Placa codigo={alerta.codigo_unidad} grande />
          <div className="mr-auto min-w-0">
            <p className="font-display text-4xl font-extrabold leading-none tabular-nums text-[#F6B51E]">
              {porcentaje(alerta.probabilidad_atraso)}
            </p>
            <p className="mt-1 text-xs text-white/75">{TEXTOS_PERFIL.subtituloProbabilidad}</p>
            <p className="mt-0.5 text-sm font-semibold text-white">{alerta.gestion}</p>
          </div>
          <div className="rounded-full bg-white px-1 py-0.5">
            <Nivel nivel={alerta.nivel_riesgo} />
          </div>
          <button
            type="button"
            onClick={onCerrar}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-semibold text-white backdrop-blur-md transition-colors hover:bg-[#F6B51E] hover:text-[#070F3F]"
          >
            <X className="size-4" />
            {TEXTOS_PERFIL.botonCerrar}
          </button>
        </header>

        <div className="mt-5 flex items-start gap-3.5 rounded-3xl border border-[#0B1FA0]/15 bg-white p-5 shadow-[0_18px_45px_-30px_rgba(7,15,63,.25)]">
          <Mascota estado={estadoPorCuadrante(cuadranteDe(alerta))} tamano={56} className="shrink-0" />
          <div className="min-w-0">
            <p className="font-display text-base font-bold tracking-[-0.04em] text-tinta">{alerta.cuadrante}</p>
            <ul className="mt-1 space-y-1 text-sm text-niebla">
              {motivos.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </div>
        </div>

        {cuotasCliente.length > 0 && (
          <Bloque
            titulo={TEXTOS_PERFIL.tituloCuotasVentana}
            detalle={TEXTOS_PERFIL.detalleCuotasVentana}
            className="mt-5"
          >
            <div className="grid items-stretch gap-3 sm:grid-cols-2">
              {[comparativa.cuota1, comparativa.cuota2].filter(Boolean).map((c) => {
                const tono = TONOS_ETAPA[tonoPorAccion(c.accion_recomendada)] ?? TONOS_ETAPA.azul
                return (
                  <div key={c.n_cuota} className={`flex flex-col justify-between rounded-2xl border p-4 ${tono.fondo} ${tono.borde}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-tinta">
                        <CalendarClock className="size-3.5" />
                        {TEXTOS_PERFIL.etiquetaCuota} {c.n_cuota}
                      </span>
                      <span className="text-xs font-semibold tabular-nums text-niebla">
                        {formatearFechaCorta(c.fecha_esperada)}
                      </span>
                    </div>
                    <div className="mt-2 flex items-baseline justify-between gap-2">
                      <span className={`font-display text-2xl font-extrabold tabular-nums ${tono.acento}`}>
                        {Math.round(Number(c.probabilidad || 0) * 100)}%
                      </span>
                      <span className="text-xs font-medium tabular-nums text-niebla">
                        {Number(c.dias_atraso_esperados || 0).toFixed(1)} {TEXTOS_PERFIL.sufijoDiasEst}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs font-semibold text-tinta">
                      {etiquetaAccionCorta(c.accion_recomendada)}
                    </p>
                  </div>
                )
              })}
            </div>
          </Bloque>
        )}

        {error && (
          <p className="mt-5 rounded-2xl border border-[#B42318]/20 bg-[#FFF1EB] p-4 text-sm text-[#B42318]">
            {error}
          </p>
        )}
        {!perfil && !error && !alerta?.esSintetica && (
          <p className="mt-5 text-sm text-niebla">{TEXTOS_PERFIL.cargando}</p>
        )}

        {alerta?.esSintetica && !perfil && (
          <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
            <Bloque
              titulo={TEXTOS_PERFIL.tituloTelemetriaSintetica}
              detalle={TEXTOS_PERFIL.detalleTelemetriaSintetica}
            >
              <p className="text-sm leading-relaxed text-niebla">
                {TEXTOS_PERFIL.textoTelemetriaSintetica}
              </p>
            </Bloque>
            <div className="min-w-0 rounded-3xl border border-tinta/10 bg-white p-5 shadow-[0_18px_45px_-30px_rgba(7,15,63,.25)]">
              <ControlSeguimiento caso={caso} onCambiar={onCambiarSeguimiento} />
            </div>
          </div>
        )}

        {perfil && (
          <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
            <div className="min-w-0 space-y-5">
              <Bloque titulo={TEXTOS_PERFIL.bloqueActividad.titulo} detalle={TEXTOS_PERFIL.bloqueActividad.detalle}>
                {perfil.serie_diaria.length ? (
                  <KmDiarios serie={perfil.serie_diaria} />
                ) : (
                  <p className="text-sm text-niebla">{TEXTOS_PERFIL.bloqueActividad.sinDatos}</p>
                )}
              </Bloque>
              <Bloque titulo={TEXTOS_PERFIL.bloqueHistorial.titulo} detalle={TEXTOS_PERFIL.bloqueHistorial.detalle}>
                <Historial semanas={perfil.historial} />
              </Bloque>
              <Bloque titulo={TEXTOS_PERFIL.bloqueHorarios.titulo} detalle={TEXTOS_PERFIL.bloqueHorarios.detalle}>
                <CuandoTrabaja turnos={perfil.turnos} porDia={perfil.km_por_dia} />
              </Bloque>
            </div>
            <div className="min-w-0 space-y-5">
              <Bloque titulo={TEXTOS_PERFIL.bloqueComparacion.titulo} detalle={TEXTOS_PERFIL.bloqueComparacion.detalle}>
                <Comparacion items={perfil.comparacion} />
              </Bloque>
              <div className="min-w-0 rounded-3xl border border-tinta/10 bg-white p-5 shadow-[0_18px_45px_-30px_rgba(7,15,63,.25)]">
                <ControlSeguimiento caso={caso} onCambiar={onCambiarSeguimiento} />
              </div>
              <p className="px-1 text-xs leading-relaxed text-niebla">{TEXTOS_PERFIL.notaPrivacidad}</p>
            </div>
          </div>
        )}
      </motion.aside>
    </motion.div>
  )
}
