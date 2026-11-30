import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import Ciudad from './Ciudad.jsx'
import Mascota from './Mascota.jsx'

const SALIDA = [0.23, 1, 0.32, 1]

export function MarcaClara({ tamano = 'text-2xl' }) {
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 40 40" className="size-8" aria-hidden="true">
        <circle cx="20" cy="20" r="17" fill="none" stroke="#85C8FF" strokeWidth="3" opacity=".45" />
        <circle cx="20" cy="20" r="9" fill="none" stroke="#85C8FF" strokeWidth="3" opacity=".8" />
        <path d="M20 20 L33 11" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="20" cy="20" r="3.5" fill="#FF6B5E" />
      </svg>
      <span className={`font-display font-extrabold text-white ${tamano}`}>Compa</span>
    </span>
  )
}

function nombreDesde(correo) {
  const base = String(correo).split('@')[0].split(/[._-]/)[0]
  return base ? base.charAt(0).toUpperCase() + base.slice(1).toLowerCase() : 'Analista'
}

// Pantalla de inicio de la demostración: no hay usuarios reales, cualquier correo entra.
export default function Inicio({ onEntrar, resumen }) {
  const [correo, setCorreo] = useState('ana@millennium.pe')
  const [clave, setClave] = useState('demo2026')
  const [fase, setFase] = useState('login')
  const [nombre, setNombre] = useState('')
  const reducido = useReducedMotion()

  function entrar(quien) {
    setNombre(quien)
    setFase('radar')
    setTimeout(() => onEntrar(quien), reducido ? 250 : 2100)
  }

  return (
    <div className="fixed inset-0 z-[70] overflow-hidden bg-[#04081A] text-white">
      <Ciudad fase={fase === 'radar' ? 'radar' : 'ciudad'} />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(4,8,26,.96)_0%,rgba(4,8,26,.82)_32%,rgba(4,8,26,.15)_60%,rgba(4,8,26,0)_76%)]" />

      <div className="absolute top-8 left-6 sm:top-12 sm:left-16 lg:left-24"><MarcaClara /></div>
      <p className="absolute top-14 right-14 hidden text-xs text-white/45 lg:block">Ciudad y vehículos ilustrativos, sin ubicaciones reales</p>

      <AnimatePresence mode="wait">
        {fase === 'login' ? (
          <motion.div
            key="login"
            exit={{ opacity: 0, x: -16, transition: { duration: 0.25, ease: SALIDA } }}
            className="absolute inset-0 flex flex-col gap-8 overflow-y-auto px-6 pt-28 pb-24 sm:px-16 lg:right-auto lg:left-24 lg:w-[34rem] lg:justify-between lg:px-0 lg:pb-10"
          >
            <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: SALIDA }}>
              <p className="text-sm italic text-[#85C8FF]">Para Millennium, Lizzo y Lima Bikes</p>
              <h1 className="mt-3 font-display text-4xl font-extrabold leading-[1.05] sm:text-[3.4rem]">Cobranza que llega antes del atraso.</h1>
              <p className="mt-4 max-w-md text-[17px] leading-relaxed text-white/75">
                Cada punto es un conductor de la flota. Compa detecta a quién ayudar esta semana y cómo, antes de que caiga en mora.
              </p>
            </motion.div>

            <motion.form
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15, duration: 0.6, ease: SALIDA }}
              onSubmit={(e) => { e.preventDefault(); entrar(nombreDesde(correo)) }}
              className="w-full max-w-[25rem] rounded-2xl bg-white p-7 text-tinta shadow-[0_30px_80px_rgba(0,0,0,.45)]"
            >
              <p className="font-display text-2xl font-bold">Ingresa a Compa</p>
              <label htmlFor="correo" className="mt-4 block text-[13px] text-niebla">Correo corporativo</label>
              <input id="correo" type="email" autoComplete="username" value={correo} onChange={(e) => setCorreo(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-linea bg-fondo px-3.5 py-3 text-[15px] outline-none transition-shadow focus:ring-2 focus:ring-[#85C8FF]" />
              <label htmlFor="clave" className="mt-4 block text-[13px] text-niebla">Contraseña</label>
              <input id="clave" type="password" autoComplete="current-password" value={clave} onChange={(e) => setClave(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-linea bg-fondo px-3.5 py-3 text-[15px] outline-none transition-shadow focus:ring-2 focus:ring-[#85C8FF]" />
              <button type="submit" className="boton-marca mt-6 w-full rounded-md py-3.5 text-[15px] font-bold text-white">Ingresar</button>
              <button type="button" onClick={() => entrar('invitado')} className="mt-3 w-full text-center text-[13.5px] font-semibold text-marca hover:underline">
                Ver la demostración sin cuenta
              </button>
              <p className="mt-3 text-center text-[11px] text-niebla">Demostración del hackathon: cualquier correo entra.</p>
            </motion.form>
          </motion.div>
        ) : (
          <motion.div
            key="radar"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0, transition: { delay: 0.2, duration: 0.45, ease: SALIDA } }}
            className="absolute top-1/2 left-6 -translate-y-1/2 sm:left-16 lg:left-24"
            aria-live="polite"
          >
            <p className="font-display text-4xl font-extrabold sm:text-5xl">{nombre === 'invitado' ? 'Hola.' : `Hola, ${nombre}.`}</p>
            <p className="mt-3 text-lg text-white/75">Armando el radar de la semana{resumen?.semana ? ` ${resumen.semana}` : ''}…</p>
            <div className="mt-6 h-1 w-72 overflow-hidden rounded-full bg-white/15">
              <motion.div className="h-full origin-left rounded-full bg-gradient-to-r from-[#85C8FF] to-[#3DDC97]"
                initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: reducido ? 0.2 : 1.8, ease: [0.77, 0, 0.175, 1] }} />
            </div>
            {resumen?.alertas ? <p className="mt-3 text-sm text-white/50">{resumen.alertas} conductores en alerta esta semana</p> : null}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="absolute right-6 bottom-6 flex items-end gap-4 sm:right-14 sm:bottom-12">
        <ul className="hidden gap-5 text-[13px] text-white/70 sm:flex">
          <li className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-[#FFB547]" />En ruta</li>
          <li className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-[#FF6B5E]" />En alerta</li>
          <li className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-[#3DDC97]" />Al día</li>
        </ul>
        <Mascota estado={fase === 'radar' ? 'feliz' : 'tranquilo'} tamano={46} />
      </div>
    </div>
  )
}
