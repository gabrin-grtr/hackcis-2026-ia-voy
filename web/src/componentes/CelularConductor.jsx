import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import Mascota from './Mascota.jsx'
import { claveAlerta } from './comunes.jsx'

// Simulación de lo que recibe el conductor. Las propuestas quedan como solicitudes:
// un asesor de Millennium las confirma antes de que cambien las condiciones del contrato.

function fechaCorta(iso) {
  const d = new Date(`${iso}T12:00:00`)
  return Number.isNaN(d.getTime()) ? 'tu próximo vencimiento' : d.toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' })
}

function opcionesPara(alerta) {
  const codigos = String(alerta.codigos_prevencion || '').split(',').filter(Boolean)
  const dia = alerta.mejor_dia_pago || 'sábado'
  const vence = fechaCorta(alerta.fecha_esperada)
  const opciones = [
    {
      id: 'pagar',
      texto: 'Voy a pagar a tiempo',
      respuesta: `¡Buenazo! Puedes pagar por Yape o en un agente antes del ${vence}. Cuando se registre te aviso.`,
      acuerdo: 'Confirmó que pagará a tiempo',
    },
  ]
  if (codigos.includes('cuota_flexible') || codigos.includes('reprogramar_antes') || alerta.capacidad_pago === 'Baja') {
    opciones.push({
      id: 'partes',
      texto: 'Pagar en 2 partes',
      respuesta: `Listo. Te propongo pagar la mitad antes del ${vence} y la otra mitad el ${dia}, que es cuando mejor te va. Un asesor te lo confirma hoy.`,
      acuerdo: `Pidió pagar en 2 partes (segunda parte el ${dia})`,
    })
  }
  if (codigos.includes('reprogramar_antes')) {
    opciones.push({
      id: 'mover',
      texto: 'Mover mi fecha unos días',
      respuesta: 'Anoté tu pedido para mover la fecha. Un asesor te llama hoy para confirmarlo y así evitamos que se cuente como atraso.',
      acuerdo: 'Pidió mover la fecha de pago',
    })
  }
  if (codigos.includes('taller_preventivo') || alerta.estado_gestion === 'VERIFICACION_OPERATIVA_TALLER') {
    opciones.push({
      id: 'taller',
      texto: 'Mi moto está en el taller',
      respuesta: 'Gracias por avisar. Te paso un taller en convenio y un asesor te llama para ver cómo te ayudamos con tu cuota mientras la reparan.',
      acuerdo: 'Avisó que el vehículo está en taller',
    })
  }
  if (codigos.includes('dia_fijo_pago')) {
    opciones.push({
      id: 'dia',
      texto: 'Elegir mi día de pago',
      respuesta: `¿Qué tal el ${dia}? Es el día después de tu mejor jornada. Si te acomoda, un asesor lo deja fijo y te recuerdo ese día.`,
      acuerdo: `Pidió fijar su día de pago el ${dia}`,
    })
  }
  opciones.push({
    id: 'persona',
    texto: 'Hablar con una persona',
    respuesta: `Claro. Un asesor de Millennium te llamará ${alerta.momento_contacto ? alerta.momento_contacto.split(', ').slice(1).join(', ') : 'hoy'}.`,
    acuerdo: 'Pidió hablar con un asesor',
  })
  return opciones
}

function hablar(texto, alTerminar) {
  if (!('speechSynthesis' in window)) return false
  window.speechSynthesis.cancel()
  const voz = new SpeechSynthesisUtterance(texto)
  voz.lang = 'es-PE'
  const voces = window.speechSynthesis.getVoices()
  voz.voice = voces.find((v) => v.lang === 'es-PE') || voces.find((v) => v.lang.startsWith('es-4') || v.lang === 'es-MX' || v.lang === 'es-US') || voces.find((v) => v.lang.startsWith('es')) || null
  voz.rate = 1
  voz.onend = alTerminar
  voz.onerror = alTerminar
  window.speechSynthesis.speak(voz)
  return true
}

function NotaDeVoz({ texto }) {
  const [sonando, setSonando] = useState(false)
  const barras = useMemo(() => Array.from({ length: 28 }, (_, i) => 6 + ((i * 37) % 17)), [])
  useEffect(() => () => window.speechSynthesis?.cancel(), [])

  function alternar() {
    if (sonando) {
      window.speechSynthesis.cancel()
      setSonando(false)
      return
    }
    if (hablar(texto, () => setSonando(false))) setSonando(true)
  }

  return (
    <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-white px-3 py-2.5 shadow-sm">
      <div className="flex items-center gap-3">
        <button
          onClick={alternar}
          aria-label={sonando ? 'Detener audio' : 'Escuchar audio de Compa'}
          className="grid size-9 shrink-0 place-items-center rounded-full bg-[#13233F] text-white"
        >
          {sonando ? (
            <svg viewBox="0 0 24 24" className="size-4" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
          ) : (
            <svg viewBox="0 0 24 24" className="ml-0.5 size-4" fill="currentColor"><path d="M7 4.5v15l13-7.5z" /></svg>
          )}
        </button>
        <div className="flex h-8 items-center gap-[3px]" aria-hidden="true">
          {barras.map((h, i) => (
            <motion.span
              key={i}
              className="w-[3px] rounded-full bg-[#13233F]/50"
              style={{ height: h }}
              animate={sonando ? { scaleY: [1, 0.4, 1.2, 1] } : { scaleY: 1 }}
              transition={sonando ? { duration: 0.9, repeat: Infinity, delay: (i % 7) * 0.08 } : { duration: 0.2 }}
            />
          ))}
        </div>
      </div>
      <p className="mt-2 text-[13px] leading-snug text-[#13233F]/80">{texto}</p>
    </div>
  )
}

function Burbuja({ de, children }) {
  const esCompa = de === 'compa'
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex ${esCompa ? 'justify-start' : 'justify-end'}`}
    >
      <div
        className={`max-w-[85%] px-3 py-2 text-[13.5px] leading-snug shadow-sm ${
          esCompa ? 'rounded-2xl rounded-tl-sm bg-white text-[#13233F]' : 'rounded-2xl rounded-tr-sm bg-[#FFD23F] font-medium text-[#13233F]'
        }`}
      >
        {children}
      </div>
    </motion.div>
  )
}

export default function CelularConductor({ alertas, acuerdos, onAcuerdo, seleccionInicial, onCambiarCaso }) {
  const conMensaje = alertas.filter((a) => a.mensaje_conductor)
  const [clave, setClave] = useState(() =>
    conMensaje.some((a) => claveAlerta(a) === seleccionInicial) ? seleccionInicial : conMensaje[0] && claveAlerta(conMensaje[0]),
  )
  const alerta = conMensaje.find((a) => claveAlerta(a) === clave)
  const [conversacion, setConversacion] = useState([])
  const [escribiendo, setEscribiendo] = useState(false)
  const pantalla = useRef(null)

  useEffect(() => {
    if (clave) onCambiarCaso?.(clave)
    setConversacion([])
    setEscribiendo(true)
    const t = setTimeout(() => setEscribiendo(false), 900)
    return () => clearTimeout(t)
  }, [clave]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    pantalla.current?.scrollTo({ top: pantalla.current.scrollHeight, behavior: 'smooth' })
  }, [conversacion, escribiendo])

  if (!alerta) {
    return <p className="text-niebla">No hay contratos con mensaje para el conductor esta semana.</p>
  }

  const opciones = opcionesPara(alerta)
  const elegida = conversacion.length > 0

  function elegir(opcion) {
    setConversacion([{ de: 'yo', texto: opcion.texto }])
    setEscribiendo(true)
    setTimeout(() => {
      setEscribiendo(false)
      setConversacion((c) => [...c, { de: 'compa', texto: opcion.respuesta }])
      onAcuerdo(clave, opcion.acuerdo)
    }, 1100)
  }

  return (
    <section aria-labelledby="titulo-celular" className="grid items-start gap-10 lg:grid-cols-[1fr_auto]">
      <div className="max-w-xl">
        <h2 id="titulo-celular" className="font-display text-3xl font-semibold leading-tight sm:text-4xl">
          Así le llega Compa al conductor
        </h2>
        <p className="mt-3 leading-relaxed text-niebla">
          Un audio corto en su idioma de todos los días y opciones con un solo toque. Nada de contratos ni formularios:
          si algo le está costando, Compa le ofrece una salida antes de que se atrase, y un asesor la confirma.
        </p>

        <label htmlFor="conductor" className="mt-8 block text-sm text-niebla">Ver el caso de</label>
        <select
          id="conductor"
          value={clave}
          onChange={(e) => setClave(e.target.value)}
          className="mt-2 w-full rounded-2xl bg-white/8 px-4 py-3 font-semibold ring-1 ring-white/15 outline-none focus:ring-taxi"
        >
          {conMensaje.map((a) => (
            <option key={claveAlerta(a)} value={claveAlerta(a)} className="bg-noche">
              {a.codigo_unidad}: {a.gestion} ({Math.round(a.probabilidad_atraso * 100)} %)
            </option>
          ))}
        </select>

        <p className="mt-3 text-xs text-niebla">Simulación: en la operación real, el mensaje sale recién cuando el analista lo aprueba en el panel.</p>

        <div className="mt-6 rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
          <p className="text-sm font-semibold">Lo que ve el analista</p>
          <p className="mt-1 text-sm text-niebla">
            {acuerdos[clave] ? (
              <>Respuesta del conductor: <b className="text-turquesa">{acuerdos[clave]}</b>. Un asesor la confirma.</>
            ) : (
              'Todavía no responde. Elige una opción en el celular para ver cómo vuelve al panel.'
            )}
          </p>
        </div>
        {elegida && (
          <button onClick={() => { setConversacion([]); onAcuerdo(clave, null) }} className="mt-4 text-sm text-niebla underline-offset-4 hover:text-tinta hover:underline">
            Reiniciar la conversación
          </button>
        )}
      </div>

      <div className="mx-auto w-[22rem] max-w-full rounded-[2.8rem] bg-[#0A1430] p-3 shadow-[0_30px_80px_-20px_rgba(0,0,0,.8)] ring-1 ring-white/15">
        <div className="relative flex h-[40rem] flex-col overflow-hidden rounded-[2.2rem] bg-[#EEF2F7]">
          <div className="absolute top-2 left-1/2 z-10 h-6 w-28 -translate-x-1/2 rounded-full bg-[#0A1430]" />
          <header className="flex items-center gap-3 bg-[#13233F] px-4 pt-10 pb-3 text-white">
            <span className="grid size-10 place-items-center rounded-full bg-white/10"><Mascota estado="tranquilo" tamano={34} /></span>
            <div>
              <p className="font-semibold leading-tight">Compa de Millennium</p>
              <p className="text-xs text-white/60">{escribiendo ? 'escribiendo…' : 'en línea'}</p>
            </div>
          </header>

          <div
            ref={pantalla}
            className="flex-1 space-y-2.5 overflow-y-auto px-3 py-4"
            style={{ backgroundImage: 'radial-gradient(rgba(19,35,63,.06) 1px, transparent 1px)', backgroundSize: '16px 16px' }}
          >
            <p className="mx-auto w-fit rounded-full bg-white/80 px-3 py-0.5 text-[11px] text-[#5B6B82]">Hoy</p>
            <AnimatePresence>
              {!escribiendo || conversacion.length ? (
                <motion.div key={`audio-${clave}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                  <NotaDeVoz texto={alerta.mensaje_conductor} />
                </motion.div>
              ) : null}
            </AnimatePresence>

            {!escribiendo && !elegida && (
              <Burbuja de="compa">¿Cómo te ayudo? Toca una opción:</Burbuja>
            )}
            {conversacion.map((m, i) => (
              <Burbuja key={i} de={m.de}>{m.texto}</Burbuja>
            ))}
            {escribiendo && (
              <div className="flex gap-1 px-2 py-1" aria-label="Compa está escribiendo">
                {[0, 1, 2].map((i) => (
                  <motion.span key={i} className="size-2 rounded-full bg-[#5B6B82]" animate={{ y: [0, -4, 0] }} transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15 }} />
                ))}
              </div>
            )}
          </div>

          {!elegida && !escribiendo && (
            <div className="space-y-1.5 border-t border-[#13233F]/10 bg-white/90 p-3">
              {opciones.map((o) => (
                <button
                  key={o.id}
                  onClick={() => elegir(o)}
                  className="w-full rounded-xl bg-[#13233F]/5 px-3 py-2.5 text-left text-sm font-semibold text-[#13233F] ring-1 ring-[#13233F]/10 transition-colors hover:bg-[#FFD23F]/40"
                >
                  {o.texto}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
