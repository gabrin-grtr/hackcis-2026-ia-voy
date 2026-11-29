import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'

export const ESTADOS_CASO = {
  pendiente: { nombre: 'Pendiente', color: 'var(--color-niebla)' },
  contactado: { nombre: 'Contactado', color: 'var(--color-azul)' },
  acuerdo: { nombre: 'Con acuerdo', color: 'var(--color-taxi)' },
  sin_respuesta: { nombre: 'Sin respuesta', color: 'var(--color-coral)' },
  cerrado: { nombre: 'Cerrado', color: 'var(--color-turquesa)' },
}

const ACCIONES = {
  pendiente: [['contactado', 'Marcar como contactado'], ['sin_respuesta', 'No respondió']],
  contactado: [['acuerdo', 'Registrar acuerdo'], ['sin_respuesta', 'No respondió'], ['cerrado', 'Cerrar caso']],
  sin_respuesta: [['contactado', 'Volver a contactar'], ['cerrado', 'Cerrar caso']],
  acuerdo: [['cerrado', 'Cerrar caso: acuerdo cumplido'], ['sin_respuesta', 'No cumplió']],
  cerrado: [['pendiente', 'Reabrir caso']],
}

export function EtiquetaEstado({ estado = 'pendiente' }) {
  const e = ESTADOS_CASO[estado] ?? ESTADOS_CASO.pendiente
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold"
      style={{ color: e.color, background: `color-mix(in srgb, ${e.color} 16%, transparent)` }}>
      <span className="size-1.5 rounded-full" style={{ background: e.color }} />
      {e.nombre}
    </span>
  )
}

function hora(fecha) {
  const d = new Date(fecha)
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('es-PE', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export default function ControlSeguimiento({ caso, onCambiar }) {
  const estado = caso?.estado ?? 'pendiente'
  const [nota, setNota] = useState('')

  function cambiar(nuevo) {
    onCambiar(nuevo, nota)
    setNota('')
  }

  return (
    <div className="rounded-2xl bg-black/15 p-4 ring-1 ring-white/8">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold">Seguimiento del caso</h3>
        <EtiquetaEstado estado={estado} />
      </div>
      <label htmlFor="nota-seguimiento" className="sr-only">Nota del contacto</label>
      <input
        id="nota-seguimiento"
        value={nota}
        onChange={(e) => setNota(e.target.value)}
        placeholder="Nota opcional, por ejemplo: pagará el jueves"
        className="mt-3 w-full rounded-xl bg-white/6 px-3 py-2 text-sm placeholder:text-niebla/70 outline-none ring-1 ring-white/10 focus:ring-taxi"
      />
      <div className="mt-3 flex flex-wrap gap-2">
        {ACCIONES[estado].map(([destino, texto]) => (
          <motion.button
            key={destino}
            whileTap={{ scale: 0.97 }}
            onClick={() => cambiar(destino)}
            className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${
              destino === 'cerrado' || destino === 'contactado' || destino === 'acuerdo'
                ? 'bg-taxi text-noche'
                : 'ring-1 ring-white/25 hover:bg-white/10'
            }`}
          >
            {texto}
          </motion.button>
        ))}
      </div>
      <AnimatePresence initial={false}>
        {caso?.eventos?.length > 0 && (
          <motion.ol initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-4 space-y-2 border-l border-white/15 pl-4">
            {[...caso.eventos].reverse().map((ev, i) => (
              <li key={`${ev.fecha}-${i}`} className="relative text-sm">
                <span className="absolute top-1.5 -left-[1.3rem] size-2 rounded-full" style={{ background: ESTADOS_CASO[ev.estado]?.color }} />
                <span className="font-semibold">{ESTADOS_CASO[ev.estado]?.nombre}</span>
                <span className="text-niebla">, {hora(ev.fecha)}</span>
                {ev.nota && <p className="text-niebla">{ev.nota}</p>}
              </li>
            ))}
          </motion.ol>
        )}
      </AnimatePresence>
    </div>
  )
}
