import { useEffect, useMemo, useState } from 'react'
import { motion } from 'motion/react'
import { obtenerPerfil } from '../api.js'
import { Nivel, Placa, cuadranteDe, porcentaje } from './comunes.jsx'
import ControlSeguimiento from './Seguimiento.jsx'
import Mascota, { estadoPorCuadrante } from './Mascota.jsx'

const promedio = (xs) => {
  const v = xs.filter((x) => x != null)
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null
}

function Bloque({ titulo, detalle, children, className = '' }) {
  return (
    <section className={`rounded-xl bg-fondo p-5 ring-1 ring-linea ${className}`}>
      <h3 className="font-display text-lg font-semibold">{titulo}</h3>
      {detalle && <p className="mt-0.5 text-sm text-niebla">{detalle}</p>}
      <div className="mt-4">{children}</div>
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

  return (
    <>
      {cambio != null && (
        <p className="mb-3 text-sm">
          Esta semana recorrió <b className="font-display">{Math.round(ultima)} km por día</b>; antes promediaba{' '}
          <b className="font-display">{Math.round(antes)}</b>.{' '}
          <span className={cambio < -0.15 ? 'font-semibold text-coral' : cambio > 0.15 ? 'font-semibold text-ambar' : 'text-turquesa'}>
            {cambio < -0.15 ? `Bajó ${Math.round(-cambio * 100)} %.` : cambio > 0.15 ? `Subió ${Math.round(cambio * 100)} %.` : 'Se mantiene en su ritmo.'}
          </span>
        </p>
      )}
      <svg viewBox={`0 0 ${ancho} ${alto + 22}`} className="w-full" role="img" aria-label="Kilómetros recorridos por día en las últimas cuatro semanas">
        <defs>
          <pattern id="sinSenal" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="6" stroke="#C9D1DC" strokeWidth="2" />
          </pattern>
        </defs>
        <rect x={ancho - paso * 7} y="0" width={paso * 7} height={alto} fill="rgba(30,64,175,.05)" />
        <text x={ancho - paso * 7 + 4} y="12" className="fill-marca text-[10px]">últimos 7 días</text>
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
              x={x} width={paso - 4} rx="2"
              initial={{ y: alto, height: 0 }}
              animate={{ y: alto - h, height: h }}
              transition={{ delay: i * 0.015, duration: 0.4 }}
              fill={reciente ? '#0B1FA0' : '#B8C3D9'}
              onMouseEnter={() => setEncima({ ...d, x: x + paso / 2 })}
              onMouseLeave={() => setEncima(null)}
            />
          )
        })}
        {yPromedio != null && (
          <g>
            <line x1="0" x2={ancho} y1={yPromedio} y2={yPromedio} stroke="#070F3F" strokeDasharray="5 5" opacity=".6" />
            <text x="4" y={yPromedio - 5} className="fill-tinta text-[10px]">su promedio previo</text>
          </g>
        )}
        <text x="0" y={alto + 16} className="fill-niebla text-[10px]">{serie[0]?.dia}</text>
        <text x={ancho} y={alto + 16} textAnchor="end" className="fill-niebla text-[10px]">{serie.at(-1)?.dia}</text>
        {encima && (
          <g pointerEvents="none">
            <rect x={Math.min(encima.x - 50, ancho - 104)} y="18" width="104" height="36" rx="6" fill="#070F3F" stroke="#070F3F" />
            <text x={Math.min(encima.x - 42, ancho - 96)} y="33" className="fill-white text-[10px] font-semibold">{encima.dia}</text>
            <text x={Math.min(encima.x - 42, ancho - 96)} y="47" className="fill-[#C9D1DC] text-[10px]">
              {Math.round(encima.km)} km, {encima.viajes ?? '–'} viajes
            </text>
          </g>
        )}
      </svg>
      {serie.some((d) => d.sin_senal) && (
        <p className="mt-2 text-xs text-niebla">Las barras rayadas son días sin señal del equipo GPS: no significan que el vehículo estuvo parado.</p>
      )}
    </>
  )
}

function Comparacion({ items }) {
  return (
    <ul className="space-y-3">
      {items.map((c) => {
        const pct = Math.round(c.peor_que * 100)
        const color = pct >= 80 ? 'var(--color-coral)' : pct >= 60 ? 'var(--color-ambar)' : 'var(--color-turquesa)'
        return (
          <li key={c.senal}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span>{c.senal}</span>
              <span className="shrink-0 text-niebla"><b className="text-tinta">{c.valor}</b> (flota: {c.mediana_flota})</span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-fondo">
              <motion.div className="h-full rounded-full" style={{ background: color }} initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.7 }} />
            </div>
            <p className="mt-1 text-xs" style={{ color }}>Peor que el {pct} % de la flota</p>
          </li>
        )
      })}
    </ul>
  )
}

function Historial({ semanas }) {
  return (
    <ol className="flex gap-2 overflow-x-auto pb-1">
      {semanas.map((s) => (
        <li key={s.semana} className="min-w-[5.5rem] flex-1 rounded-lg bg-fondo p-3 text-center ring-1 ring-linea">
          <p className="text-xs text-niebla">Semana {s.semana}</p>
          <p className="mt-1 font-display text-xl font-semibold">{s.probabilidad != null ? porcentaje(s.probabilidad) : '–'}</p>
          <p className="text-[11px] text-niebla">riesgo estimado</p>
          <p className={`mt-2 rounded-full px-2 py-0.5 text-xs font-semibold ${
            s.atraso == null ? 'bg-fondo text-niebla' : s.atraso ? 'bg-coral/20 text-coral' : 'bg-turquesa/15 text-turquesa'}`}>
            {s.atraso == null ? 'En gestión' : s.atraso ? 'Se atrasó' : 'Pagó'}
          </p>
        </li>
      ))}
    </ol>
  )
}

function CuandoTrabaja({ turnos, porDia }) {
  const totalTurnos = Object.values(turnos).reduce((a, b) => a + b, 0) || 1
  const colores = { 'Mañana': '#0B1FA0', Tarde: '#7C93D6', Madrugada: '#070F3F' }
  const maxKm = Math.max(1, ...porDia.map((d) => d.km))
  const mejor = porDia.reduce((a, b) => (b.km > (a?.km ?? -1) ? b : a), null)
  return (
    <>
      <div className="flex h-4 overflow-hidden rounded-full">
        {Object.entries(turnos).map(([t, v]) => (
          <div key={t} style={{ width: `${(v / totalTurnos) * 100}%`, background: colores[t] }} title={`${t}: ${Math.round((v / totalTurnos) * 100)} %`} />
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-niebla">
        {Object.entries(turnos).map(([t, v]) => (
          <span key={t} className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full" style={{ background: colores[t] }} />{t} {Math.round((v / totalTurnos) * 100)} %
          </span>
        ))}
      </div>
      {porDia.length > 0 && (
        <>
          <div className="mt-5 flex h-24 items-end gap-1.5">
            {porDia.map((d) => (
              <div key={d.dia} className="flex flex-1 flex-col items-center gap-1">
                <motion.div
                  className={`w-full rounded-t-md ${d.dia === mejor?.dia ? 'bg-marca' : 'bg-linea'}`}
                  initial={{ height: 0 }} animate={{ height: `${(d.km / maxKm) * 80}px` }} transition={{ duration: 0.5 }}
                />
                <span className="text-[11px] text-niebla">{d.dia}</span>
              </div>
            ))}
          </div>
          {mejor && <p className="mt-2 text-xs text-niebla">Su mejor día es el <b className="text-taxi">{mejor.dia}</b>: buen momento para cobrar al día siguiente.</p>}
        </>
      )}
    </>
  )
}

export default function PerfilVehiculo({ alerta, enLinea, caso, onCambiarSeguimiento, onCerrar }) {
  const [perfil, setPerfil] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let vigente = true
    setPerfil(null)
    setError('')
    obtenerPerfil(alerta.codigo_unidad, enLinea)
      .then((p) => vigente && setPerfil(p))
      .catch((e) => vigente && setError(e.message))
    return () => { vigente = false }
  }, [alerta.codigo_unidad, enLinea])

  useEffect(() => {
    const alPresionar = (e) => e.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', alPresionar)
    return () => window.removeEventListener('keydown', alPresionar)
  }, [onCerrar])

  const motivos = useMemo(() => [alerta.motivo_principal, ...String(alerta.otros_motivos || '').split(' | ')].filter(Boolean), [alerta])

  return (
    <motion.div className="fixed inset-0 z-[60] flex justify-end bg-[#070F3F]/40" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: 0.3 } }} exit={{ opacity: 0, transition: { duration: 0.2 } }} onClick={onCerrar}>
      <motion.aside
        role="dialog" aria-modal="true" aria-label={`Perfil de ${alerta.codigo_unidad}`}
        initial={{ transform: 'translateX(100%)' }}
        animate={{ transform: 'translateX(0%)', transition: { duration: 0.4, ease: [0.32, 0.72, 0, 1] } }}
        exit={{ transform: 'translateX(100%)', transition: { duration: 0.25, ease: [0.32, 0.72, 0, 1] } }}
        onClick={(e) => e.stopPropagation()}
        className="panel barra-scroll h-full w-full max-w-5xl overflow-y-auto p-5 sm:p-8"
      >
        <header className="flex flex-wrap items-center gap-4">
          <Placa codigo={alerta.codigo_unidad} grande />
          <div className="mr-auto">
            <p className="font-display text-4xl font-bold leading-none tabular-nums">{porcentaje(alerta.probabilidad_atraso)}</p>
            <p className="mt-1 text-xs text-niebla">probabilidad de 7 o más días de atraso</p>
            <p className="text-sm font-semibold">{alerta.gestion}</p>
          </div>
          <Nivel nivel={alerta.nivel_riesgo} />
          <button onClick={onCerrar} className="rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-[#C9D1DC] hover:bg-fondo">Cerrar</button>
        </header>

        <div className="mt-6 flex items-start gap-3 rounded-lg bg-fondo p-4 ring-1 ring-linea">
          <Mascota estado={estadoPorCuadrante(cuadranteDe(alerta))} tamano={56} className="shrink-0" />
          <div>
            <p className="font-semibold">{alerta.cuadrante}</p>
            <ul className="mt-1 space-y-1 text-sm text-niebla">
              {motivos.map((m) => <li key={m}>{m}</li>)}
            </ul>
          </div>
        </div>

        {error && <p className="mt-6 rounded-lg bg-coral/15 p-4 text-sm text-coral">{error}</p>}
        {!perfil && !error && <p className="mt-6 text-niebla">Cargando el perfil…</p>}

        {perfil && (
          <div className="mt-6 grid gap-5 lg:grid-cols-[1.35fr_1fr]">
            <div className="space-y-5">
              <Bloque titulo="Su actividad día a día" detalle="Kilómetros por día en las 4 semanas antes de su vencimiento.">
                {perfil.serie_diaria.length ? <KmDiarios serie={perfil.serie_diaria} /> : (
                  <p className="text-sm text-niebla">No hay datos diarios de GPS disponibles para esta unidad.</p>
                )}
              </Bloque>
              <Bloque titulo="Historial semana a semana" detalle="Riesgo que estimó el modelo y lo que pasó después.">
                <Historial semanas={perfil.historial} />
              </Bloque>
              <Bloque titulo="Cuándo trabaja" detalle="Reparto de su actividad por turno y kilómetros por día de la semana.">
                <CuandoTrabaja turnos={perfil.turnos} porDia={perfil.km_por_dia} />
              </Bloque>
            </div>
            <div className="space-y-5">
              <Bloque titulo="Por qué está en alerta" detalle="Cómo se compara con el resto de la flota esta semana.">
                <Comparacion items={perfil.comparacion} />
              </Bloque>
              <ControlSeguimiento caso={caso} onCambiar={onCambiarSeguimiento} />
              <p className="text-xs leading-relaxed text-niebla">
                Por protección de datos personales, el perfil no muestra ubicaciones, zonas ni rutas del conductor: solo indicadores de actividad.
              </p>
            </div>
          </div>
        )}
      </motion.aside>
    </motion.div>
  )
}
