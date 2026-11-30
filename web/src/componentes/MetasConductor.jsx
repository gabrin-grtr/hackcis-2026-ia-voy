import { useEffect, useState } from 'react'
import { AnimatePresence, animate, motion, useReducedMotion } from 'motion/react'
import { TRAMOS_PUNTAJE, soles } from '../programa.js'
import { InteractiveHoverButton } from '@/components/ui/interactive-hover-button'

// Metas personales del conductor. Son privadas: no se envían al panel del analista.
// El ahorro queda bloqueado en una cuenta del conductor en una entidad aliada y se libera al
// cumplir la meta. Millennium no recibe ese dinero (captar ahorros requiere autorización SBS).

const PLANTILLAS = [
  { tipo: 'infocorp', nombre: 'Salir de Infocorp', monto: 1000, texto: 'Pagar una deuda reportada' },
  { tipo: 'familia', nombre: 'Útiles para mis hijos', monto: 300, texto: 'Algo para la familia' },
  { tipo: 'propia', nombre: 'Mi propia meta', monto: 500, texto: 'Ropa, un viaje, lo que quieras' },
]

// Referencias aproximadas de precios en Lima para que el monto diario se entienda.
const RITMOS = [
  { diario: 3, comparacion: 'lo que cuesta una gaseosa' },
  { diario: 5, comparacion: 'un desayuno al paso' },
  { diario: 10, comparacion: 'un menú' },
]

function fechaEn(dias) {
  const d = new Date()
  d.setDate(d.getDate() + dias)
  return d.toLocaleDateString('es-PE', { day: 'numeric', month: 'long', year: 'numeric' })
}

function NuevaMeta({ onCrear, onCancelar, plantilla }) {
  const [nombre, setNombre] = useState(plantilla.nombre)
  const [monto, setMonto] = useState(plantilla.monto)
  return (
    <motion.form
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
      onSubmit={(e) => { e.preventDefault(); if (monto > 0) onCrear({ ...plantilla, nombre: nombre.trim() || plantilla.nombre, monto: Number(monto) }) }}
      className="space-y-3 rounded-2xl bg-white p-4 shadow-sm"
    >
      <p className="text-[13px] font-semibold text-[#13233F]">{plantilla.tipo === 'infocorp' ? '¿Cuánto debes?' : 'Tu meta'}</p>
      {plantilla.tipo !== 'infocorp' && (
        <input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={40} aria-label="Nombre de la meta"
          className="w-full rounded-lg bg-[#EEF2F7] px-3 py-2 text-[13px] outline-none focus:ring-2 focus:ring-[#85C8FF]" />
      )}
      <label className="flex items-center gap-2 rounded-lg bg-[#EEF2F7] px-3 py-2 text-[13px] focus-within:ring-2 focus-within:ring-[#85C8FF]">
        <span className="font-semibold text-[#5B6B82]">S/</span>
        <input type="number" min="1" max="100000" value={monto} onChange={(e) => setMonto(e.target.value)} aria-label="Monto"
          className="w-full bg-transparent font-semibold outline-none" />
      </label>
      {plantilla.tipo === 'infocorp' && (
        <p className="text-[11px] leading-snug text-[#5B6B82]">
          Escribe el monto que ves en tu reporte. Puedes revisarlo gratis en la SBS (Reporte de Deudas). Compa no consulta tu reporte por ti.
        </p>
      )}
      <div className="flex gap-2">
        <InteractiveHoverButton type="submit" className="w-auto flex-1 rounded-lg py-2 text-[13px] font-bold">Armar mi plan</InteractiveHoverButton>
        <InteractiveHoverButton type="button" onClick={onCancelar} className="w-28 rounded-lg py-2 text-[13px] font-semibold">Cancelar</InteractiveHoverButton>
      </div>
    </motion.form>
  )
}

function PlanMeta({ meta, onAhorrar, onRitmo, onQuitar }) {
  const [sumado, setSumado] = useState(null)
  const ritmo = RITMOS.find((r) => r.diario === meta.diario) ?? { diario: meta.diario, comparacion: 'lo que elegiste' }
  const libre = !RITMOS.some((r) => r.diario === meta.diario)
  const falta = Math.max(0, meta.monto - meta.ahorrado)
  const dias = Math.ceil(falta / ritmo.diario)
  const avance = Math.min(1, meta.ahorrado / meta.monto)
  const lista = falta === 0
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[11px] text-[#5B6B82]">{meta.tipo === 'infocorp' ? 'Pagar mi deuda' : 'Mi meta'}</p>
          <p className="font-display text-[18px] font-bold leading-tight text-[#070F3F]">{meta.nombre}</p>
        </div>
        <button onClick={onQuitar} aria-label={`Quitar la meta ${meta.nombre}`} className="text-[11px] text-[#5B6B82] hover:text-[#13233F]">Quitar</button>
      </div>

      <p className="mt-2 flex items-baseline justify-between text-[13px] text-[#13233F]">
        <span><b>{soles(meta.ahorrado)}</b> de {soles(meta.monto)}</span>
        <span className="flex items-center gap-1 text-[11px] font-semibold text-[#5B6B82]">
          <svg viewBox="0 0 24 24" className="size-3" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
            {lista ? <path d="M7 11V7a5 5 0 0 1 9.6-2" /> : <path d="M7 11V7a5 5 0 0 1 10 0v4" />}<rect x="4" y="11" width="16" height="10" rx="2" />
          </svg>
          {lista ? 'Liberado' : 'Bloqueado'}
        </span>
      </p>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#E7EEFF]">
        <div className="barra h-full w-full rounded-full bg-[#067647]" style={{ transform: `scaleX(${Math.max(0.02, avance)})` }} />
      </div>

      {lista ? (
        <motion.p initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', duration: 0.45, bounce: 0.25 }}
          className="mt-3 rounded-xl bg-[#E8F5EE] px-3 py-2 text-[12.5px] text-[#064E30]">
          {meta.tipo === 'infocorp'
            ? `¡Lo juntaste! ${soles(meta.monto)} pasan a tu cuenta. Paga, pide tu constancia y en unas 3 semanas tu deuda figura como pagada.`
            : `¡Meta cumplida! ${soles(meta.monto)} pasan a tu cuenta.`}
        </motion.p>
      ) : (
        <>
          <div className="mt-3 grid grid-cols-4 gap-1.5" role="radiogroup" aria-label="Cuánto apartar al día">
            {RITMOS.map((r) => (
              <button key={r.diario} role="radio" aria-checked={r.diario === ritmo.diario} onClick={() => onRitmo(r.diario)}
                className={`rounded-lg py-1.5 text-[12px] font-bold ${r.diario === ritmo.diario ? 'bg-[#0B1FA0] text-white' : 'bg-[#EEF2F7] text-[#13233F]'}`}>
                {soles(r.diario)}
              </button>
            ))}
            <label className={`flex items-center rounded-lg px-1.5 text-[12px] font-bold ${libre ? 'bg-[#0B1FA0] text-white' : 'bg-[#EEF2F7] text-[#13233F]'}`}>
              <span className="sr-only">Otro monto diario</span>{libre && 'S/'}
              <input type="number" min="1" max="500" placeholder="Otro" value={libre ? meta.diario : ''}
                onChange={(e) => { const v = Math.max(1, Math.min(500, Number(e.target.value) || 1)); onRitmo(v) }}
                className="w-full min-w-0 bg-transparent pl-0.5 text-center outline-none placeholder:text-current placeholder:opacity-70" />
            </label>
          </div>
          <p className="mt-2 text-[12.5px] leading-snug text-[#13233F]">
            Con {soles(ritmo.diario)} al día{libre ? '' : `, ${ritmo.comparacion}`}, lo logras en <b>{dias} días</b>: el {fechaEn(dias)}.
          </p>
          {meta.tipo === 'infocorp' && (
            <ol className="mt-2 space-y-1 text-[11.5px] leading-snug text-[#5B6B82]">
              <li>1. Pregunta a quien le debes si te hace descuento por pagar todo junto.</li>
              <li>2. Junta el monto con tu alcancía, sin tocar tu cuota.</li>
              <li>3. Paga y pide tu constancia: figura como pagada en unas 3 semanas.</li>
            </ol>
          )}
          <p className="mt-2 text-[11px] text-[#5B6B82]">Queda bloqueado hasta cumplir la meta; ahí se libera a tu cuenta.</p>
          <div className="relative mt-3">
            <InteractiveHoverButton onClick={() => { onAhorrar(ritmo.diario); setSumado({ id: Date.now(), monto: ritmo.diario }) }}
              className="w-full rounded-lg py-2 text-[13px] font-bold">
              Hoy aparté {soles(ritmo.diario)}
            </InteractiveHoverButton>
            <AnimatePresence>
              {sumado && (
                <motion.span key={sumado.id} aria-live="polite"
                  initial={{ opacity: 0, y: 0, scale: 0.9 }} animate={{ opacity: [0, 1, 1, 0], y: -26, scale: 1 }}
                  transition={{ duration: 0.9, ease: [0.23, 1, 0.32, 1], times: [0, 0.15, 0.7, 1] }}
                  onAnimationComplete={() => setSumado(null)}
                  className="pointer-events-none absolute right-3 top-0 rounded-full bg-[#067647] px-2 py-0.5 text-[11px] font-bold text-white">
                  +{soles(sumado.monto)}
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </>
      )}
    </div>
  )
}

function Numero({ valor }) {
  const [mostrado, setMostrado] = useState(valor)
  const reducido = useReducedMotion()
  useEffect(() => {
    if (reducido) { setMostrado(valor); return undefined }
    const control = animate(mostrado, valor, { duration: 0.45, ease: [0.23, 1, 0.32, 1], onUpdate: (v) => setMostrado(Math.round(v)) })
    return () => control.stop()
  }, [valor]) // eslint-disable-line react-hooks/exhaustive-deps
  return <span className="tabular-nums">{mostrado}</span>
}

function PuntajeCompa({ puntaje }) {
  const [abierto, setAbierto] = useState(false)
  const { total, tramo, siguiente, partes } = puntaje
  return (
    <div className="rounded-2xl bg-[#070F3F] p-4 text-white shadow-sm">
      <div className="flex items-baseline justify-between">
        <p className="text-[12px] text-white/70">Tu Puntaje Compa</p>
        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-bold text-[#85C8FF]">{tramo.nombre}</span>
      </div>
      <p className="font-display text-[34px] font-bold leading-none">
        <Numero valor={total} />
        <span className="text-[15px] font-semibold text-white/50"> / 1000</span>
      </p>
      <div className="relative mt-3 h-2 rounded-full bg-white/15">
        <div className="barra h-full w-full rounded-full bg-[#85C8FF]" style={{ transform: `scaleX(${total / 1000})` }} />
        {TRAMOS_PUNTAJE.slice(1).map((t) => <span key={t.desde} className="absolute top-[-3px] h-[14px] w-px bg-white/40" style={{ left: `${t.desde / 10}%` }} />)}
      </div>
      <p className="mt-2 text-[12.5px] leading-snug text-white/85">
        {tramo.puntos > 0 ? <>Tu próximo financiamiento con Millennium tendría la tasa <b>{tramo.puntos} {tramo.puntos === 1 ? 'punto' : 'puntos'} más baja</b>.</> : 'Paga a tiempo y ahorra seguido para ganar una tasa preferencial.'}
        {siguiente && <> Con {siguiente.desde - total} puntos más llegas a {siguiente.nombre.toLowerCase()}.</>}
      </p>
      <button onClick={() => setAbierto((v) => !v)} aria-expanded={abierto} className="mt-2 text-[11.5px] font-semibold text-[#85C8FF] underline-offset-2 hover:underline">
        {abierto ? 'Ocultar' : '¿Cómo se calcula?'}
      </button>
      <AnimatePresence initial={false}>
        {abierto && (
          <motion.ul initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden">
            {partes.map((p) => (
              <li key={p.nombre} className="mt-2 text-[11.5px]">
                <span className="flex justify-between text-white/80"><span>{p.nombre}</span><span>{p.valor} de {p.maximo}</span></span>
                <span className="mt-1 block h-1 rounded-full bg-white/15"><span className="barra block h-full w-full rounded-full bg-white/70" style={{ transform: `scaleX(${p.valor / p.maximo})` }} /></span>
              </li>
            ))}
            <li className="mt-2 text-[11px] leading-snug text-white/60">Es solo de Millennium: no es Infocorp ni usa tu ubicación. Atrasarte sin avisar lo baja.</li>
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}

export default function MetasConductor({ metas, onCambiar, cuotaCubierta, puntaje }) {
  const [creando, setCreando] = useState(null)
  const actualizar = (i, cambio) => onCambiar(metas.map((m, j) => (j === i ? { ...m, ...cambio } : m)))

  return (
    <div className="space-y-3 px-3 py-4">
      <div className="rounded-2xl bg-white p-4 shadow-sm">
        <p className="font-display text-[20px] font-bold leading-tight text-[#070F3F]">Tus metas</p>
        <p className="mt-1 text-[12.5px] leading-snug text-[#13233F]">
          Primero tu cuota del vehículo; lo que sobra va a tus metas.
          {cuotaCubierta ? ' Tu cuota de esta semana ya está cubierta.' : ' Esta semana aún falta completar tu cuota.'}
        </p>
        <p className="mt-2 text-[11px] text-[#5B6B82]">Tu ahorro queda bloqueado a tu nombre y se libera a tu cuenta al cumplir la meta. Solo tú ves tus metas.</p>
      </div>

      <PuntajeCompa puntaje={puntaje} />

      <AnimatePresence initial={false}>
        {metas.map((m, i) => (
          <motion.div key={m.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            <PlanMeta
              meta={m}
              onRitmo={(diario) => actualizar(i, { diario })}
              onAhorrar={(monto) => actualizar(i, { ahorrado: Math.min(m.monto, m.ahorrado + monto), dias: (m.dias || 0) + 1 })}
              onQuitar={() => onCambiar(metas.filter((_, j) => j !== i))}
            />
          </motion.div>
        ))}
      </AnimatePresence>

      {creando ? (
        <NuevaMeta
          plantilla={creando}
          onCancelar={() => setCreando(null)}
          onCrear={(meta) => { onCambiar([...metas, { ...meta, id: `${meta.tipo}-${Date.now()}`, ahorrado: 0, diario: 3, dias: 0 }]); setCreando(null) }}
        />
      ) : (
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-[13px] font-semibold text-[#13233F]">{metas.length ? 'Agregar otra meta' : '¿Para qué quieres ahorrar?'}</p>
          <div className="mt-2 space-y-1.5">
            {PLANTILLAS.map((p) => (
              <button key={p.tipo} onClick={() => setCreando(p)}
                className="flex w-full items-center justify-between rounded-xl bg-[#EEF2F7] px-3 py-2.5 text-left hover:bg-[#E7EEFF]">
                <span>
                  <span className="block text-[13px] font-bold text-[#13233F]">{p.nombre}</span>
                  <span className="block text-[11px] text-[#5B6B82]">{p.texto}</span>
                </span>
                <span className="text-[18px] leading-none text-[#0B1FA0]" aria-hidden="true">+</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
