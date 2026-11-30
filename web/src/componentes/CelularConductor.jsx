import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import Mascota from './Mascota.jsx'
import MetasConductor from './MetasConductor.jsx'
import { claveAlerta } from './comunes.jsx'
import { COMODIN, LIZZO, abonadoSemana, estadoConductor, frasesDelDia, puntajeCompa, soles } from '../programa.js'

// Simulación de lo que recibe el conductor. Las propuestas quedan como solicitudes:
// un asesor de Millennium las confirma antes de que cambien las condiciones del contrato.

function fechaCorta(iso) {
  const d = new Date(`${iso}T12:00:00`)
  return Number.isNaN(d.getTime()) ? 'tu próximo vencimiento' : d.toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' })
}

function opcionesPara(alerta) {
  const programa = estadoConductor(alerta)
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
      respuesta: `Listo. Te propongo pagar la mitad antes del ${vence} y la otra mitad el ${dia}, que es cuando mejor te va. Te lo confirmo hoy.`,
      acuerdo: `Pidió pagar en 2 partes (segunda parte el ${dia})`,
    })
  }
  if (codigos.includes('cuota_flexible') || alerta.capacidad_pago === 'Baja') {
    opciones.push({
      id: 'alcancia',
      texto: 'Pagar de a pocos cada día',
      respuesta: `Activé tu alcancía: ${soles(programa.abonoDiario)} al día por Yape o Plin. En 6 días tu cuota está completa y tu racha sigue.`,
      acuerdo: `Activó la alcancía diaria (${soles(programa.abonoDiario)} por día)`,
    })
  }
  opciones.push(programa.comodines > 0
    ? {
        id: 'imprevisto',
        texto: `Tuve un imprevisto (usar comodín, tienes ${programa.comodines})`,
        respuesta: `Gracias por avisar antes. Usamos 1 comodín: esta semana pagas ${soles(programa.mitad)} y lo que falta se suma a tus próximas ${COMODIN.repartirEn} cuotas (${soles(programa.recargo)} más cada una). Tu racha de ${programa.racha} cuotas sigue.`,
        acuerdo: `Usó 1 comodín: paga ${soles(programa.mitad)} y reparte el resto en ${COMODIN.repartirEn} cuotas`,
      }
    : {
        id: 'imprevisto',
        texto: 'Tuve un imprevisto',
        respuesta: `Gracias por avisar antes. Todavía no tienes comodín (lo ganas con ${programa.proximoComodin} cuotas puntuales más), pero te llamo hoy para ver cómo te ayudamos sin que te atrases.`,
        acuerdo: 'Avisó un imprevisto antes del vencimiento (sin comodín disponible)',
      })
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
      texto: 'Mi vehículo está en el taller',
      respuesta: 'Gracias por avisar. Si fue un accidente, tu nivel Lizzo+ queda congelado mientras dure la reparación. Te paso un taller en convenio y te llamo para ver tu cuota.',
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
    texto: 'Hablar con Rosa',
    respuesta: `Claro. Te llamo ${alerta.momento_contacto ? alerta.momento_contacto.split(', ').slice(1).join(', ') : 'hoy'}.`,
    acuerdo: 'Pidió hablar con un asesor',
  })
  return opciones
}

export const PREGUNTAS_SUGERIDAS = ['¿Cuánto pago y cuándo?', '¿Dónde pago?', '¿Cuántos comodines tengo?', '¿Cuándo será mío el vehículo?']
const MAX_PREGUNTAS = 2

// Respuestas simples con los datos de este conductor. Lo que no entiende pasa a la asesora.
function responder(pregunta, alerta) {
  const p = pregunta.toLowerCase()
  const e = estadoConductor(alerta)
  const vence = fechaCorta(alerta.fecha_esperada)
  const tiene = (...palabras) => palabras.some((w) => p.includes(w))
  if (tiene('comod', 'imprevist', 'emergencia')) {
    return e.comodines > 0
      ? `Tienes ${e.comodines} ${e.comodines === 1 ? 'comodín' : 'comodines'}. Si avisas antes del vencimiento, esa semana pagas ${soles(e.mitad)} y el resto se reparte en ${COMODIN.repartirEn} cuotas.`
      : `Todavía no tienes comodín. Lo ganas con ${e.proximoComodin} cuotas puntuales más.`
  }
  if (tiene('dónde', 'donde', 'yape', 'plin', 'agente', 'cómo pago', 'como pago')) {
    return 'Puedes pagar por Yape, Plin o en cualquier agente. Usa tu código de contrato como referencia y el pago se registra solo.'
  }
  if (tiene('cuánto', 'cuanto', 'debo', 'monto', 'cuota', 'cuándo pago', 'cuando pago', 'vence', 'fecha')) {
    return `Tu cuota de esta semana es de ${soles(e.cuotaSemanal)} y vence el ${vence}. Si prefieres, con ${soles(e.abonoDiario)} al día la completas.`
  }
  if (tiene('mía', 'mia', 'mío', 'mio', 'dueño', 'dueno', 'termino', 'falta', 'acabo')) {
    const mes = e.fechaDueno ? e.fechaDueno.toLocaleDateString('es-PE', { month: 'long', year: 'numeric' }) : 'pronto'
    return `Ya llevas ${Math.round(e.avance * 100)} % de tu vehículo. Si sigues puntual, es tuyo en ${mes}. Lo más cercano: ${e.siguiente ? `en ${e.faltan} cuotas, ${e.siguiente.titulo.charAt(0).toLowerCase() + e.siguiente.titulo.slice(1)}` : 'ya ganaste todos los premios'}.`
  }
  if (tiene('premio', 'tasa', 'racha', 'nivel', 'mantenimiento', 'lizzo', 'top', 'vip')) {
    return `Estás en Lizzo+ ${e.nivel.nombre}. Si pagas a tiempo esta semana, ${e.ciclo.siPaga.tipo === 'sube' ? `subes a ${e.ciclo.siPaga.nombre}` : `te mantienes en ${e.ciclo.siPaga.nombre}`}. Llevas ${e.racha} cuotas puntuales seguidas. ${e.siguiente ? `Te faltan ${e.faltan} para: ${e.siguiente.titulo.charAt(0).toLowerCase() + e.siguiente.titulo.slice(1)}.` : 'Ya ganaste todos los premios.'}`
  }
  return null
}

function elegirVozNatural(voces) {
  const prioridades = [
    (v) => /natural|online|neural/i.test(v.name) && v.lang.startsWith('es'),
    (v) => /google/i.test(v.name) && v.lang.startsWith('es'),
    (v) => v.lang === 'es-PE',
    (v) => v.lang.startsWith('es-4') || v.lang === 'es-MX' || v.lang === 'es-US',
    (v) => v.lang.startsWith('es'),
  ]
  for (const regla of prioridades) {
    const hallada = voces.find(regla)
    if (hallada) return hallada
  }
  return null
}

function hablarNavegador(texto, alTerminar) {
  if (!('speechSynthesis' in window)) return false
  window.speechSynthesis.cancel()
  const voz = new SpeechSynthesisUtterance(texto)
  voz.lang = 'es-PE'
  voz.voice = elegirVozNatural(window.speechSynthesis.getVoices())
  voz.rate = 1.02
  voz.pitch = 1.04
  voz.onend = alTerminar
  voz.onerror = alTerminar
  window.speechSynthesis.speak(voz)
  return true
}

function NotaDeVoz({ texto }) {
  const [sonando, setSonando] = useState(false)
  const [cargando, setCargando] = useState(false)
  const audioRef = useRef(null)
  const urlRef = useRef(null)
  const barras = useMemo(() => Array.from({ length: 28 }, (_, i) => 6 + ((i * 37) % 17)), [])

  function limpiarAudio() {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current = null
    }
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current)
      urlRef.current = null
    }
    window.speechSynthesis?.cancel()
  }

  useEffect(() => limpiarAudio, [])

  async function alternar() {
    if (sonando || cargando) {
      limpiarAudio()
      setCargando(false)
      setSonando(false)
      return
    }
    setCargando(true)
    try {
      const resp = await fetch('/api/voz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ texto }),
      })
      if (!resp.ok) throw new Error('Sin voz neural en API')
      const blob = await resp.blob()
      const url = URL.createObjectURL(blob)
      urlRef.current = url
      const audio = new Audio(url)
      audioRef.current = audio
      audio.onended = () => {
        limpiarAudio()
        setSonando(false)
      }
      audio.onerror = () => {
        limpiarAudio()
        setSonando(false)
      }
      setCargando(false)
      setSonando(true)
      await audio.play()
    } catch {
      setCargando(false)
      if (hablarNavegador(texto, () => setSonando(false))) setSonando(true)
    }
  }

  return (
    <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-white px-3 py-2.5 shadow-sm">
      <div className="flex items-center gap-3">
        <button
          onClick={alternar}
          aria-label={sonando ? 'Detener audio' : 'Escuchar audio de Compa'}
          className="grid size-9 shrink-0 place-items-center rounded-full bg-[#13233F] text-white"
        >
          {cargando ? (
            <span className="size-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
          ) : sonando ? (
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

const NOMBRES_MES = ['Hace 2 meses', 'Mes pasado', 'Este mes']

function NivelLizzo({ e }) {
  const [abierto, setAbierto] = useState(false)
  const proximo = LIZZO[e.nivel.numero] // siguiente nivel, si existe
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-[12px] text-[#5B6B82]">Tu nivel en Lizzo+</p>
        <span className="flex gap-1" aria-label={`Nivel ${e.nivel.numero} de 3`}>
          {LIZZO.map((n) => <span key={n.numero} className={`h-1.5 w-5 rounded-full ${n.numero <= e.nivel.numero ? 'bg-[#0B1FA0]' : 'bg-[#E7EEFF]'}`} />)}
        </span>
      </div>
      <p className="font-display text-[22px] font-bold text-[#070F3F]">{e.nivel.nombre}</p>

      <div className="mt-2 grid grid-cols-3 gap-1.5 text-center" aria-label="Meses puntuales del ciclo">
        {e.ciclo.meses.map((m, i) => (
          <div key={i} className={`rounded-lg px-1 py-1.5 text-[10.5px] leading-tight ${m === true ? 'bg-[#E8F5EE] text-[#064E30]' : m === false ? 'bg-[#FFEDEB] text-[#8A1C12]' : m === 'pendiente' ? 'bg-[#E7EEFF] text-[#0B1FA0]' : 'bg-[#EEF2F7] text-[#5B6B82]'}`}>
            <span className="block font-bold">{m === true ? 'Puntual' : m === false ? 'No puntual' : m === 'pendiente' ? 'En juego' : 'Sin datos'}</span>
            {NOMBRES_MES[i]}
          </div>
        ))}
      </div>

      <div className="mt-3 flex gap-1.5" aria-label="Últimas 8 cuotas">
        {e.ultimas.map((ok, i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full ${ok === null ? 'bg-[#EEF2F7]' : ok ? 'bg-[#067647]' : 'bg-[#FF6B5E]'}`} />
        ))}
      </div>
      <p className="mt-1 text-[11px] text-[#5B6B82]">{e.racha} {e.racha === 1 ? 'cuota puntual seguida' : 'cuotas puntuales seguidas'}</p>

      <button onClick={() => setAbierto((v) => !v)} aria-expanded={abierto} className="mt-2 text-[12px] font-semibold text-[#0B1FA0] underline-offset-2 hover:underline">
        {abierto ? 'Ocultar beneficios' : `Ver tus beneficios ${e.nivel.nombre}`}
      </button>
      <AnimatePresence initial={false}>
        {abierto && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden">
            <ul className="mt-2 space-y-1 text-[12px] text-[#13233F]">
              {e.nivel.beneficios.map((b) => <li key={b} className="flex gap-1.5"><span className="text-[#067647]" aria-hidden="true">✓</span>{b}</li>)}
            </ul>
            <p className="mt-2 text-[11px] font-bold text-[#0B1FA0]">Nuevo con Compa</p>
            <ul className="mt-1 space-y-1 text-[12px] text-[#13233F]">
              {LIZZO.slice(0, e.nivel.numero).flatMap((n) => n.compa).map((b) => <li key={b} className="flex gap-1.5"><span className="text-[#0B1FA0]" aria-hidden="true">+</span>{b}</li>)}
            </ul>
            {proximo && (
              <p className="mt-2 rounded-lg bg-[#EEF2F7] px-2.5 py-1.5 text-[11.5px] text-[#13233F]">
                En {proximo.nombre} sumas: {[...proximo.beneficios.filter((b) => !e.nivel.beneficios.includes(b)), ...proximo.compa].slice(0, 3).join(', ').toLowerCase()}.
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function MiMoto({ alerta, frecuencia, onFrecuencia }) {
  const e = estadoConductor(alerta)
  const abonado = abonadoSemana(alerta, e)
  const mes = e.fechaDueno ? e.fechaDueno.toLocaleDateString('es-PE', { month: 'long', year: 'numeric' }) : 'pronto'
  const vence = new Date(`${alerta.fecha_esperada}T12:00:00`).toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric' })
  return (
    <div className="space-y-3 px-3 py-4">
      <div className="rounded-2xl bg-[#0B1FA0] p-4 text-white shadow-sm">
        <p className="text-[12px] text-white/70">Tu meta de esta semana</p>
        <p className="mt-0.5 font-display text-[26px] font-bold leading-tight">{soles(abonado)} <span className="text-[17px] font-semibold text-white/70">de {soles(e.cuotaSemanal)}</span></p>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-white/20">
          <motion.div className="h-full origin-left rounded-full bg-[#85C8FF]" style={{ width: `${Math.max(3, (abonado / e.cuotaSemanal) * 100)}%` }}
            initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }} />
        </div>
        <p className="mt-2 text-[12.5px] text-white/85">Vence el {vence}. Con {soles(e.abonoDiario)} al día la completas.</p>
        <p className="mt-3 rounded-xl bg-white/10 px-3 py-2 text-[12.5px] leading-snug">
          {e.ciclo.enJuego ? (
            <>Esta cuota decide tu nivel: a tiempo, {e.ciclo.siPaga.tipo === 'sube' ? <>subes a <b>Lizzo+ {e.ciclo.siPaga.nombre}</b></> : <>te mantienes en <b>Lizzo+ {e.ciclo.siPaga.nombre}</b></>}; con atraso, {e.ciclo.siNoPaga.tipo === 'baja' ? <>bajas a <b>{e.ciclo.siNoPaga.nombre}</b></> : <>te quedas en <b>{e.ciclo.siNoPaga.nombre}</b></>}.</>
          ) : (
            <>Pagándola a tiempo sigues sumando para tu nivel Lizzo+.</>
          )}
        </p>
      </div>

      <NivelLizzo e={e} />

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-white p-3 shadow-sm">
          <p className="text-[11px] text-[#5B6B82]">Tu vehículo</p>
          <p className="font-display text-lg font-bold text-[#070F3F]">{Math.round(e.avance * 100)} % tuyo</p>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#E7EEFF]"><motion.div className="h-full origin-left rounded-full bg-[#0B1FA0]" style={{ width: `${Math.max(3, e.avance * 100)}%` }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.1, duration: 0.6, ease: [0.23, 1, 0.32, 1] }} /></div>
          <p className="mt-1.5 text-[11px] text-[#5B6B82]">Dueño en {mes}</p>
        </div>
        <div className="rounded-2xl bg-white p-3 shadow-sm">
          <p className="text-[11px] text-[#5B6B82]">Comodines</p>
          <p className="font-display text-lg font-bold text-[#070F3F]">{e.comodines} de {COMODIN.maximo}</p>
          <p className="text-[11px] text-[#5B6B82]">
            {e.comodines < COMODIN.maximo ? `Ganas otro con ${e.proximoComodin} cuotas puntuales más` : 'Tienes el máximo guardado'}
          </p>
        </div>
      </div>

      <button onClick={() => onFrecuencia(frecuencia === 'apagado' ? 'auto' : 'apagado')}
        className="mx-auto block pt-1 text-[11px] text-[#5B6B82] underline-offset-2 hover:underline">
        {frecuencia === 'apagado' ? 'Volver a recibir mensajes de avance' : 'Silenciar mensajes de avance'}
      </button>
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
          esCompa ? 'rounded-2xl rounded-tl-sm bg-white text-[#13233F]' : 'rounded-2xl rounded-tr-sm bg-[#0B1FA0] font-medium text-white'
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
  const [pestana, setPestana] = useState('chat')
  const [preguntando, setPreguntando] = useState(false)
  const [frecuencias, setFrecuencias] = useState({})
  const [metas, setMetas] = useState({})
  const [hechas, setHechas] = useState(0)
  const [borrador, setBorrador] = useState('')
  const pantalla = useRef(null)

  useEffect(() => {
    if (clave) onCambiarCaso?.(clave)
    setConversacion([])
    setPestana('chat')
    setPreguntando(false)
    setHechas(0)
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

  // Diario solo para quien tiene alcancía activa o está a punto de un premio; el resto, semanal.
  const sugerida = String(acuerdos[clave] || '').includes('alcancía') || estadoConductor(alerta).faltan <= 2 ? 'diario' : 'semanal'
  const elegidaFrecuencia = frecuencias[clave]
  const frecuencia = elegidaFrecuencia === 'apagado' ? 'apagado' : sugerida
  const frases = frasesDelDia(alerta)
  const frase = frases[new Date().getDate() % frases.length]
  const opciones = [...opcionesPara(alerta)]
  opciones.splice(opciones.length - 1, 0, { id: 'pregunta', texto: 'Tengo una pregunta' })
  const elegida = conversacion.length > 0 && !preguntando

  function preguntar(texto) {
    const limpio = texto.trim()
    if (!limpio || hechas >= MAX_PREGUNTAS) return
    setBorrador('')
    setConversacion((c) => [...c, { de: 'yo', texto: limpio }])
    setEscribiendo(true)
    const n = hechas + 1
    setHechas(n)
    setTimeout(() => {
      setEscribiendo(false)
      const respuesta = responder(limpio, alerta)
      const extra = n >= MAX_PREGUNTAS ? ' Para algo más, toca "Hablar con Rosa".' : ''
      setConversacion((c) => [...c, { de: 'compa', texto: (respuesta ?? 'Esa pregunta se la paso a Rosa para que te responda bien. Te escribe hoy.') + extra }])
      if (!respuesta) onAcuerdo(clave, `Hizo una pregunta para la asesora: "${limpio.slice(0, 80)}"`)
    }, 900)
  }

  function elegir(opcion) {
    if (opcion.id === 'pregunta') {
      setPreguntando(true)
      setConversacion([{ de: 'compa', texto: `Claro, pregúntame. Puedo responderte hasta ${MAX_PREGUNTAS} preguntas sobre tu cuota, tus pagos o tu moto.` }])
      return
    }
    setConversacion((c) => (preguntando ? [...c, { de: 'yo', texto: opcion.texto }] : [{ de: 'yo', texto: opcion.texto }]))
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
          Un audio corto firmado por su asesora y opciones con un solo toque. En "Mi vehículo" ve su nivel Lizzo+, qué cuota lo decide, cuánto del vehículo ya es suyo
          y su racha. En "Metas" arma un plan para lo que le importa, como salir de Infocorp o algo para sus hijos,
          siempre después de cubrir su cuota. Si algo le está costando, tiene una salida antes de atrasarse.
        </p>

        <label htmlFor="conductor" className="mt-8 block text-sm text-niebla">Ver el caso de</label>
        <select
          id="conductor"
          value={clave}
          onChange={(e) => setClave(e.target.value)}
          className="mt-2 w-full rounded-lg bg-fondo px-4 py-3 font-semibold ring-1 ring-linea outline-none focus:ring-taxi"
        >
          {conMensaje.map((a) => (
            <option key={claveAlerta(a)} value={claveAlerta(a)}>
              {a.codigo_unidad}: {a.gestion} ({Math.round(a.probabilidad_atraso * 100)} %)
            </option>
          ))}
        </select>

        <p className="mt-3 text-xs text-niebla">Simulación: en la operación real, el mensaje sale recién cuando el analista lo aprueba en el panel.</p>

        <div className="mt-6 rounded-lg bg-fondo p-4 ring-1 ring-linea">
          <p className="text-sm font-semibold">Lo que ve el analista</p>
          <p className="mt-1 text-sm text-niebla">
            {acuerdos[clave] ? (
              <>Respuesta del conductor: <b className="text-turquesa">{acuerdos[clave]}</b>. Un asesor la confirma.</>
            ) : (
              'Todavía no responde. Elige una opción en el celular para ver cómo vuelve al panel.'
            )}
          </p>
        </div>
        {(elegida || preguntando) && (
          <button onClick={() => { setConversacion([]); setPreguntando(false); setHechas(0); onAcuerdo(clave, null) }} className="mt-4 text-sm text-niebla underline-offset-4 hover:text-tinta hover:underline">
            Reiniciar la conversación
          </button>
        )}
      </div>

      <div className="mx-auto w-[22rem] max-w-full rounded-[2.8rem] bg-[#0A1430] p-3 shadow-[0_30px_80px_-20px_rgba(0,0,0,.8)] ring-1 ring-linea">
        <div className="relative flex h-[40rem] flex-col overflow-hidden rounded-[2.2rem] bg-[#EEF2F7]">
          <div className="absolute top-2 left-1/2 z-10 h-6 w-28 -translate-x-1/2 rounded-full bg-[#0A1430]" />
          <header className="flex items-center gap-3 bg-[#13233F] px-4 pt-10 pb-3 text-white">
            <span className="relative grid size-10 place-items-center rounded-full bg-[#85C8FF] font-bold text-[#070F3F]">
              R
              <span className="absolute -right-1 -bottom-1 grid size-5 place-items-center rounded-full bg-white"><Mascota estado="tranquilo" tamano={16} /></span>
            </span>
            <div>
              <p className="font-semibold leading-tight">Rosa, Millennium</p>
              <p className="text-xs text-white/60">{escribiendo ? 'escribiendo…' : 'Tu asesora, con ayuda de Compa'}</p>
            </div>
          </header>
          <nav className="flex bg-[#13233F] px-3 text-[13px] font-semibold text-white/60">
            {[['chat', 'Mensajes'], ['moto', 'Mi vehículo'], ['metas', 'Metas']].map(([id, nombre]) => (
              <button key={id} onClick={() => setPestana(id)} aria-pressed={pestana === id}
                className={`relative flex-1 py-2 ${pestana === id ? 'text-white' : 'hover:text-white/80'}`}>
                {nombre}
                {pestana === id && <motion.span layoutId="pestana-celular" className="absolute inset-x-3 bottom-0 h-[3px] rounded-t bg-[#85C8FF]" transition={{ type: 'spring', duration: 0.35, bounce: 0.15 }} />}
              </button>
            ))}
          </nav>

          {pestana === 'metas' ? (
            <motion.div key="metas" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.16 }} className="flex-1 overflow-y-auto">
              <MetasConductor
                metas={metas[clave] ?? []}
                onCambiar={(lista) => setMetas((x) => ({ ...x, [clave]: lista }))}
                cuotaCubierta={abonadoSemana(alerta) >= estadoConductor(alerta).cuotaSemanal}
                puntaje={puntajeCompa(alerta, metas[clave] ?? [])}
              />
            </motion.div>
          ) : pestana === 'moto' ? (
            <motion.div key="moto" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.16 }} className="flex-1 overflow-y-auto"><MiMoto alerta={alerta} frecuencia={frecuencia} onFrecuencia={(f) => setFrecuencias((x) => ({ ...x, [clave]: f }))} /></motion.div>
          ) : (
          <>
          <div
            ref={pantalla}
            className="flex-1 space-y-2.5 overflow-y-auto px-3 py-4"
            style={{ backgroundImage: 'radial-gradient(rgba(19,35,63,.06) 1px, transparent 1px)', backgroundSize: '16px 16px' }}
          >
            <p className="mx-auto w-fit rounded-full bg-white/80 px-3 py-0.5 text-[11px] text-[#5B6B82]">Hoy</p>
            {frecuencia !== 'apagado' && (
              <p className="mx-auto max-w-[88%] rounded-xl bg-[#E7EEFF]/80 px-3 py-1.5 text-center text-[12px] leading-snug text-[#0B1FA0]">
                {frase}
              </p>
            )}
            <AnimatePresence>
              {!escribiendo || conversacion.length ? (
                <motion.div key={`audio-${clave}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                  <NotaDeVoz texto={alerta.mensaje_conductor} />
                </motion.div>
              ) : null}
            </AnimatePresence>

            {!escribiendo && !elegida && !preguntando && (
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

          {!elegida && !escribiendo && !preguntando && (
            <div className="max-h-52 space-y-1.5 overflow-y-auto border-t border-[#13233F]/10 bg-white/90 p-3">
              {opciones.map((o, i) => (
                <motion.button
                  key={o.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: [0, 0.04, 0.07, 0.1, 0.12, 0.14, 0.16, 0.18][i] ?? 0.18, duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => elegir(o)}
                  className="w-full rounded-xl bg-[#13233F]/5 px-3 py-2.5 text-left text-sm font-semibold text-[#13233F] ring-1 ring-[#13233F]/10 transition-colors hover:bg-[#E8EDFB]"
                >
                  {o.texto}
                </motion.button>
              ))}
            </div>
          )}
          {preguntando && !escribiendo && (
            <div className="space-y-2 border-t border-[#13233F]/10 bg-white/90 p-3">
              {hechas < MAX_PREGUNTAS ? (
                <>
                  <div className="flex flex-wrap gap-1.5">
                    {PREGUNTAS_SUGERIDAS.map((q) => (
                      <button key={q} onClick={() => preguntar(q)} className="rounded-full bg-[#E7EEFF] px-3 py-1.5 text-[12px] font-semibold text-[#0B1FA0] hover:bg-[#D6E2FF]">{q}</button>
                    ))}
                  </div>
                  <form onSubmit={(ev) => { ev.preventDefault(); preguntar(borrador) }} className="flex gap-2">
                    <input value={borrador} onChange={(ev) => setBorrador(ev.target.value)} maxLength={120}
                      placeholder={`Escribe tu pregunta (${MAX_PREGUNTAS - hechas} de ${MAX_PREGUNTAS})`}
                      className="min-w-0 flex-1 rounded-full bg-[#EEF2F7] px-3.5 py-2 text-[13px] outline-none focus:ring-2 focus:ring-[#85C8FF]" />
                    <button type="submit" aria-label="Enviar pregunta" className="grid size-9 shrink-0 place-items-center rounded-full bg-[#0B1FA0] text-white">
                      <svg viewBox="0 0 24 24" className="size-4" fill="currentColor"><path d="M3 20.5 21 12 3 3.5v6.6l12 1.9-12 1.9z" /></svg>
                    </button>
                  </form>
                </>
              ) : (
                <button onClick={() => { setPreguntando(false); elegir(opciones.find((o) => o.id === 'persona')) }}
                  className="w-full rounded-xl bg-[#0B1FA0] px-3 py-2.5 text-sm font-bold text-white">Hablar con Rosa</button>
              )}
            </div>
          )}
          </>
          )}
        </div>
      </div>
    </section>
  )
}
