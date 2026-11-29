import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CUADRANTES, Nivel, Placa, claveAlerta, cuadranteDe, porcentaje } from './comunes.jsx'
import Mascota, { estadoPorCuadrante } from './Mascota.jsx'
import ControlSeguimiento from './Seguimiento.jsx'

const CONSEJO = {
  crisis: 'Este caso es urgente: no puede trabajar igual y ya venía atrasándose. Hablemos hoy.',
  costando: 'Quiere pagar, pero algo le está frenando. Mejor ayudarle antes de que se atrase.',
  prioriza: 'Sigue trabajando normal, así que puede pagar. Toca pedirle una fecha concreta.',
  leve: 'Va bien. Un recordatorio amable es suficiente.',
}

function Cuadro({ activo }) {
  const celda = (clave) => (
    <div
      className={`rounded-lg px-3 py-2 text-xs leading-snug transition-colors ${
        activo === clave ? 'bg-taxi font-semibold text-noche' : 'bg-white/5 text-niebla'
      }`}
    >
      {CUADRANTES[clave].titulo}
    </div>
  )
  return (
    <div className="grid grid-cols-[auto_1fr_1fr] gap-1.5 text-xs">
      <span />
      <span className="px-1 text-niebla">Paga a tiempo</span>
      <span className="px-1 text-niebla">Viene atrasándose</span>
      <span className="self-center pr-2 text-niebla">Bajó su actividad</span>
      {celda('costando')}
      {celda('crisis')}
      <span className="self-center pr-2 text-niebla">Trabaja normal</span>
      {celda('leve')}
      {celda('prioriza')}
    </div>
  )
}

function Dato({ titulo, children }) {
  return (
    <div>
      <dt className="text-xs text-niebla">{titulo}</dt>
      <dd className="mt-0.5 text-sm font-semibold">{children}</dd>
    </div>
  )
}

export default function Ficha({ alerta, aprobado, onAprobar, acuerdo, onVerCelular, caso, onCambiarSeguimiento, onVerPerfil }) {
  const [mensaje, setMensaje] = useState('')
  useEffect(() => { setMensaje(aprobado ?? alerta?.mensaje_conductor ?? '') }, [alerta, aprobado])

  if (!alerta) {
    return (
      <aside className="vidrio flex min-h-[30rem] items-center justify-center rounded-3xl p-8 text-center text-niebla">
        Elige un punto del radar o un contrato de la cola para ver su ficha.
      </aside>
    )
  }

  const otros = String(alerta.otros_motivos || '').split(' | ').filter(Boolean)
  const medidas = String(alerta.medidas_preventivas || '').split(' | ').filter(Boolean)

  return (
    <AnimatePresence mode="wait">
      <motion.aside
        key={claveAlerta(alerta)}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.25 }}
        className="vidrio rounded-3xl p-6 lg:p-7"
        aria-live="polite"
      >
        <header className="flex flex-wrap items-center gap-4">
          <Placa codigo={alerta.codigo_unidad} grande />
          <div className="mr-auto">
            <p className="font-display text-4xl font-bold leading-none tabular-nums">{porcentaje(alerta.probabilidad_atraso)}</p>
            <p className="mt-1 text-xs text-niebla">probabilidad de 7 o más días de atraso</p>
          </div>
          <Nivel nivel={alerta.nivel_riesgo} />
        </header>
        <button onClick={onVerPerfil} className="mt-4 w-full rounded-2xl bg-white/6 px-4 py-2.5 text-left text-sm font-semibold ring-1 ring-white/15 transition-colors hover:bg-white/10">
          Ver perfil completo: actividad, historial y comparación con la flota
        </button>

        <div className="mt-5 flex items-center gap-3 rounded-2xl bg-white/5 p-3 ring-1 ring-white/10">
          <Mascota estado={aprobado ? 'feliz' : estadoPorCuadrante(cuadranteDe(alerta))} tamano={52} className="shrink-0" />
          <p className="text-sm leading-snug">{aprobado ? '¡Listo! El mensaje quedó aprobado. Pasemos al siguiente.' : CONSEJO[cuadranteDe(alerta)]}</p>
        </div>

        <h3 className="mt-6 mb-2 text-sm font-semibold">¿Puede o quiere pagar?</h3>
        <Cuadro activo={cuadranteDe(alerta)} />

        <h3 className="mt-6 mb-2 text-sm font-semibold">Por qué está en alerta</h3>
        <p className="border-l-2 border-taxi pl-3 leading-relaxed">{alerta.motivo_principal}</p>
        {otros.map((m) => (
          <p key={m} className="mt-2 border-l-2 border-white/15 pl-3 text-sm text-niebla">{m}</p>
        ))}

        <dl className="mt-6 grid gap-4 rounded-2xl bg-black/15 p-4 ring-1 ring-white/8 sm:grid-cols-2">
          <div className="sm:col-span-2"><Dato titulo="Qué hacer">{alerta.accion_recomendada}</Dato></div>
          <Dato titulo="Canal">{alerta.canal}</Dato>
          <Dato titulo="Responsable">{alerta.responsable}</Dato>
          <Dato titulo="Cuándo contactar">{alerta.momento_contacto || 'Sin contacto'}</Dato>
          <Dato titulo="Revisión humana">{alerta.requiere_revision_humana ? 'Sí, antes de actuar' : 'No'}</Dato>
        </dl>

        {medidas.length > 0 && (
          <div className="mt-6">
            <h3 className="mb-2 text-sm font-semibold">Para que no caiga en mora</h3>
            <ul className="space-y-2">
              {medidas.map((m) => (
                <li key={m} className="flex gap-2.5 text-sm leading-snug">
                  <span className="mt-1.5 size-2 shrink-0 rounded-full bg-turquesa" />
                  <span>{m}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {alerta.mensaje_conductor ? (
          <div className="mt-6">
            <label htmlFor="mensaje" className="text-sm font-semibold">Mensaje para el conductor</label>
            <div className="mt-2 rounded-2xl rounded-bl-sm bg-[#DCF8C6] p-3 text-[#13233F] shadow-lg">
              <textarea
                id="mensaje"
                value={mensaje}
                onChange={(e) => setMensaje(e.target.value)}
                disabled={Boolean(aprobado)}
                rows={3}
                className="w-full resize-none bg-transparent text-sm leading-relaxed outline-none disabled:opacity-80"
              />
              <p className="text-right text-[11px] text-[#5B6B82]">Borrador de WhatsApp</p>
            </div>
            <AnimatePresence mode="wait">
              {aprobado ? (
                <motion.p
                  key="ok"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="mt-3 inline-flex items-center gap-2 rounded-full bg-turquesa/15 px-4 py-2 text-sm font-semibold text-turquesa"
                >
                  Mensaje aprobado para envío
                </motion.p>
              ) : (
                <motion.button
                  key="btn"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => onAprobar(mensaje)}
                  className="mt-3 rounded-full bg-taxi px-5 py-2.5 font-semibold text-noche shadow-[0_8px_24px_-8px_rgba(255,210,63,.7)] transition hover:brightness-105"
                >
                  Aprobar mensaje
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        ) : (
          <p className="mt-6 rounded-2xl bg-white/5 p-4 text-sm text-niebla">Este caso no lleva mensaje automático: lo gestiona una persona.</p>
        )}

        {acuerdo && (
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-5 rounded-2xl bg-taxi/12 p-4 ring-1 ring-taxi/40">
            <p className="text-xs text-niebla">Respuesta del conductor</p>
            <p className="mt-0.5 font-semibold text-taxi">{acuerdo}</p>
            <p className="mt-1 text-xs text-niebla">Pendiente de confirmación por un asesor.</p>
          </motion.div>
        )}

        <div className="mt-6">
          <ControlSeguimiento caso={caso} onCambiar={onCambiarSeguimiento} />
        </div>

        {alerta.mensaje_conductor && (
          <button onClick={onVerCelular} className="mt-4 block text-sm font-semibold text-tinta underline decoration-taxi decoration-2 underline-offset-4 hover:text-taxi">
            Ver cómo le llega en su celular
          </button>
        )}
      </motion.aside>
    </AnimatePresence>
  )
}
