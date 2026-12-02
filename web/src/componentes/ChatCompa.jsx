import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { preguntarACompa } from '../api.js'
import Mascota from './Mascota.jsx'
import { InteractiveHoverButton } from '@/components/ui/interactive-hover-button'

const SUGERENCIAS = ['¿Qué resultados logra Compa?', '¿Cómo evitamos que caigan en mora?', '¿Cómo funciona con Lizzo+?', 'Resumen de la cartera', '¿A quién llamo primero hoy?']

function Burbuja({ rol, texto }) {
  const esCompa = rol === 'compa'
  const pareceDatos = esCompa && /^[[{]/.test(texto.trim())
  const partes = texto.split('**')
  return (
    <div className={`flex items-end gap-2 ${esCompa ? 'justify-start' : 'justify-end'}`}>
      {esCompa && <Mascota estado="tranquilo" tamano={28} />}
      <div
        className={`max-w-[88%] whitespace-pre-wrap rounded-lg px-4 py-2.5 text-sm leading-relaxed ${
          esCompa ? 'rounded-bl-sm bg-fondo ring-1 ring-linea' : 'rounded-br-sm bg-azul text-white'
        } ${pareceDatos ? 'font-mono text-xs' : ''}`}
      >
        {partes.map((parte, i) => (i % 2 ? <b key={i} className="font-display">{parte}</b> : parte))}
      </div>
    </div>
  )
}

export default function ChatCompa({ abierto, onCerrar, enLinea, modo, iaBloqueada, resumenCartera = null }) {
  const [mensajes, setMensajes] = useState([
    { rol: 'compa', texto: 'Hola, soy Compa. Pregúntame por los resultados del modelo, los hallazgos de negocio, Lizzo+ o el resumen de la cartera.' },
  ])
  const [texto, setTexto] = useState('')
  const [pensando, setPensando] = useState(false)
  // Al llegar la respuesta, Compa pone cara de idea un momento y vuelve a sonreír.
  const [respondio, setRespondio] = useState(false)
  const pensabaAntes = useRef(false)
  useEffect(() => {
    const acabaDeResponder = pensabaAntes.current && !pensando
    pensabaAntes.current = pensando
    if (!acabaDeResponder) return undefined
    setRespondio(true)
    const t = setTimeout(() => setRespondio(false), 1600)
    return () => clearTimeout(t)
  }, [pensando])
  const [modoActual, setModoActual] = useState(modo)

  useEffect(() => {
    if (!abierto) return undefined
    const alPresionar = (e) => { if (e.key === 'Escape') onCerrar() }
    window.addEventListener('keydown', alPresionar)
    return () => window.removeEventListener('keydown', alPresionar)
  }, [abierto, onCerrar])
  const fin = useRef(null)

  useEffect(() => { fin.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [mensajes, pensando])

  async function enviar(pregunta) {
    const limpio = pregunta.trim()
    if (!limpio || pensando) return
    const historialPrevio = mensajes.slice(-6)
    setMensajes((m) => [...m, { rol: 'yo', texto: limpio }])
    setTexto('')
    setPensando(true)
    try {
      const r = await preguntarACompa(limpio, historialPrevio, resumenCartera)
      setModoActual(r.modo)
      setMensajes((m) => [...m, { rol: 'compa', texto: r.respuesta }])
    } catch {
      setMensajes((m) => [
        ...m,
        {
          rol: 'compa',
          texto: 'No pude conectar con el servicio de chat ahora mismo. Si estás en local, enciende la API (`uvicorn src.api.servidor:app --port 8010`) o despliega en Netlify con `GEMINI_API_KEY`.',
        },
      ])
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
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1, transition: { duration: 0.22, ease: [0.23, 1, 0.32, 1] } }}
          exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.15, ease: [0.23, 1, 0.32, 1] } }}
          style={{ transformOrigin: 'bottom right' }}
          className="panel fixed right-4 bottom-24 z-40 flex h-[min(36rem,75vh)] w-[min(26rem,calc(100vw-2rem))] flex-col rounded-xl shadow-2xl sm:right-6"
        >
          <header className="flex items-center justify-between border-b border-linea px-5 py-4">
            <div className="flex items-center gap-3">
              <Mascota estado={pensando ? 'pensando' : respondio ? 'idea' : 'tranquilo'} tamano={44} />
              <div>
              <p className="font-display text-lg font-semibold">Compa</p>
              <p className="text-xs text-niebla">{(modoActual ?? modo) === 'IA' ? 'IA conectada' : !enLinea ? 'Asistente en línea listo' : iaBloqueada ? 'Modo local: datos reales protegidos' : 'Modo local (sin clave de IA)'}</p>
              </div>
            </div>
            <button onClick={onCerrar} className="rounded-full px-3 py-1 text-sm text-niebla hover:bg-fondo hover:text-tinta">Cerrar</button>
          </header>

          <div className="barra-scroll flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {mensajes.map((m, i) => <Burbuja key={i} {...m} />)}
            {pensando && <p className="pl-9 text-xs text-niebla">Compa está revisando la cartera…</p>}
            <div ref={fin} />
          </div>

          <div className="flex gap-2 overflow-x-auto px-4 pb-2">
            {SUGERENCIAS.map((s) => (
              <button key={s} onClick={() => enviar(s)} className="shrink-0 rounded-full bg-fondo px-3 py-1.5 text-xs text-tinta ring-1 ring-linea hover:bg-fondo">
                {s}
              </button>
            ))}
          </div>

          <form onSubmit={(e) => { e.preventDefault(); enviar(texto) }} className="flex gap-2 border-t border-linea p-3">
            <label htmlFor="pregunta" className="sr-only">Pregunta para Compa</label>
            <input
              id="pregunta"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="Por ejemplo: ¿por qué está en alerta UNI0084?"
              className="min-w-0 flex-1 rounded-full bg-fondo px-4 py-2 text-sm placeholder:text-niebla outline-none ring-1 ring-linea focus:ring-taxi"
            />
            <InteractiveHoverButton type="submit" disabled={pensando} className="w-28 px-4 py-2 text-sm font-bold">
              Enviar
            </InteractiveHoverButton>
          </form>
        </motion.section>
      )}
    </AnimatePresence>
  )
}
