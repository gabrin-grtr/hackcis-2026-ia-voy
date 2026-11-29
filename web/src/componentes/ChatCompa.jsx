import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { preguntarACompa } from '../api.js'
import Mascota from './Mascota.jsx'

const SUGERENCIAS = ['¿A quién llamo primero hoy?', '¿Cómo evitamos que caigan en mora?', 'Resumen de la cartera', 'Simula cupo 25%']

function Burbuja({ rol, texto }) {
  const esCompa = rol === 'compa'
  const pareceDatos = esCompa && /^[[{]/.test(texto.trim())
  const partes = texto.split('**')
  return (
    <div className={`flex items-end gap-2 ${esCompa ? 'justify-start' : 'justify-end'}`}>
      {esCompa && <Mascota estado="tranquilo" tamano={28} className="shrink-0" />}
      <div
        className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
          esCompa ? 'rounded-bl-sm bg-white/8 ring-1 ring-white/10' : 'rounded-br-sm bg-azul text-white'
        } ${pareceDatos ? 'font-mono text-xs' : ''}`}
      >
        {partes.map((parte, i) => (i % 2 ? <b key={i} className="font-display">{parte}</b> : parte))}
      </div>
    </div>
  )
}

export default function ChatCompa({ abierto, onCerrar, enLinea }) {
  const [mensajes, setMensajes] = useState([
    { rol: 'compa', texto: 'Hola, soy Compa. Pregúntame a quién llamar, por qué un contrato está en alerta o qué pasa si cambiamos una regla.' },
  ])
  const [texto, setTexto] = useState('')
  const [pensando, setPensando] = useState(false)
  const fin = useRef(null)

  useEffect(() => { fin.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [mensajes, pensando])

  async function enviar(pregunta) {
    const limpio = pregunta.trim()
    if (!limpio || pensando) return
    setMensajes((m) => [...m, { rol: 'yo', texto: limpio }])
    setTexto('')
    if (!enLinea) {
      setMensajes((m) => [...m, { rol: 'compa', texto: 'Para conversar conmigo hay que encender la API: uvicorn src.api.servidor:app --port 8000' }])
      return
    }
    setPensando(true)
    try {
      const r = await preguntarACompa(limpio)
      setMensajes((m) => [...m, { rol: 'compa', texto: r.respuesta }])
    } catch (error) {
      setMensajes((m) => [...m, { rol: 'compa', texto: `No pude responder: ${error.message}` }])
    } finally {
      setPensando(false)
    }
  }

  return (
    <AnimatePresence>
      {abierto && (
        <motion.section
          role="dialog"
          aria-label="Conversación con Compa"
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 24, scale: 0.98 }}
          transition={{ type: 'spring', stiffness: 320, damping: 30 }}
          className="vidrio-denso fixed right-4 bottom-24 z-40 flex h-[min(36rem,75vh)] w-[min(26rem,calc(100vw-2rem))] flex-col rounded-3xl shadow-2xl sm:right-6"
        >
          <header className="flex items-center justify-between border-b border-white/10 px-5 py-4">
            <div className="flex items-center gap-3">
              <Mascota estado={pensando ? 'pensando' : 'feliz'} tamano={44} />
              <div>
              <p className="font-display text-lg font-semibold">Compa</p>
              <p className="text-xs text-niebla">{enLinea ? 'Conectado a la cartera' : 'Sin conexión a la API'}</p>
              </div>
            </div>
            <button onClick={onCerrar} className="rounded-full px-3 py-1 text-sm text-niebla hover:bg-white/10 hover:text-tinta">Cerrar</button>
          </header>

          <div className="barra-scroll flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {mensajes.map((m, i) => <Burbuja key={i} {...m} />)}
            {pensando && <p className="pl-9 text-xs text-niebla">Compa está revisando la cartera…</p>}
            <div ref={fin} />
          </div>

          <div className="flex gap-2 overflow-x-auto px-4 pb-2">
            {SUGERENCIAS.map((s) => (
              <button key={s} onClick={() => enviar(s)} className="shrink-0 rounded-full bg-white/6 px-3 py-1.5 text-xs text-tinta ring-1 ring-white/10 hover:bg-white/12">
                {s}
              </button>
            ))}
          </div>

          <form onSubmit={(e) => { e.preventDefault(); enviar(texto) }} className="flex gap-2 border-t border-white/10 p-3">
            <label htmlFor="pregunta" className="sr-only">Pregunta para Compa</label>
            <input
              id="pregunta"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="Por ejemplo: ¿por qué está en alerta UNI0084?"
              className="min-w-0 flex-1 rounded-full bg-white/8 px-4 py-2 text-sm placeholder:text-niebla/70 outline-none ring-1 ring-white/10 focus:ring-taxi"
            />
            <button type="submit" className="rounded-full bg-taxi px-4 text-sm font-semibold text-noche disabled:opacity-50" disabled={pensando}>
              Enviar
            </button>
          </form>
        </motion.section>
      )}
    </AnimatePresence>
  )
}
