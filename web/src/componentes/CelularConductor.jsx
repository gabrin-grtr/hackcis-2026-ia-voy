import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  Award,
  Bell,
  BellOff,
  CheckCircle2,
  Clock,
  MessageSquare,
  RotateCcw,
  Send,
  ShieldAlert,
  Smartphone,
  Sparkles,
  UserCheck,
} from 'lucide-react'
import Mascota from './Mascota.jsx'
import MetasConductor from './MetasConductor.jsx'
import { COLOR_NIVEL, FocoTutorial, claveAlerta } from './comunes.jsx'
import {
  COMODIN,
  ESTILOS_NIVEL_LIZZO,
  LIZZO,
  abonadoSemana,
  estadoConductor,
  frasesDelDia,
  puntajeCompa,
  soles,
} from '../programa.js'
import { InteractiveHoverButton } from '@/components/ui/interactive-hover-button'

// Simulación de lo que recibe el conductor tras la aprobación en Casos.
// Toda solicitud especial queda pendiente de confirmación por el asesor de Millennium.

const ETIQUETAS_PREVENCION = {
  cuota_flexible: 'Cuota flexible',
  reprogramar_antes: 'Reprogramar antes del vencimiento',
  taller_preventivo: 'Seguimiento por taller',
  dia_fijo_pago: 'Día fijo de pago',
}

function fechaCorta(iso) {
  const d = new Date(`${iso}T12:00:00`)
  return Number.isNaN(d.getTime())
    ? 'tu próximo vencimiento'
    : d.toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' })
}

function codigosPrevencionDe(alerta) {
  return String(alerta?.codigos_prevencion || '')
    .split(',')
    .map((c) => c.trim())
    .filter(Boolean)
}

function opcionesPara(alerta) {
  const programa = estadoConductor(alerta)
  const codigos = codigosPrevencionDe(alerta)
  const dia = alerta.mejor_dia_pago || 'sábado'
  const vence = fechaCorta(alerta.fecha_esperada)

  const opciones = [
    {
      id: 'pagar',
      texto: 'Voy a pagar a tiempo',
      respuesta: `¡Buenazo! Puedes pagar por Yape, Plin o en un agente antes del ${vence}. Cuando se registre te aviso por aquí.`,
      acuerdo: 'Confirmó que pagará a tiempo',
      requiereConfirmacion: false,
    },
  ]

  if (codigos.includes('cuota_flexible') || codigos.includes('reprogramar_antes') || alerta.capacidad_pago === 'Baja') {
    opciones.push({
      id: 'partes',
      texto: 'Solicitar pago en dos partes',
      respuesta: `Registré tu solicitud para pagar en dos partes: la mitad antes del ${vence} y la otra mitad el ${dia}, que es cuando mejor te va. Un asesor de Millennium la revisará y te confirmará hoy.`,
      acuerdo: `Solicitó pagar en dos partes con segunda entrega el ${dia}`,
      requiereConfirmacion: true,
    })
  }

  if (codigos.includes('cuota_flexible') || alerta.capacidad_pago === 'Baja') {
    opciones.push({
      id: 'alcancia',
      texto: 'Solicitar alcancía diaria',
      respuesta: `Registré tu solicitud de alcancía diaria por ${soles(programa.abonoDiario)} al día mediante Yape o Plin para completar la cuota en seis días. Un asesor de Millennium la confirmará hoy.`,
      acuerdo: `Solicitó alcancía diaria de ${soles(programa.abonoDiario)} por día`,
      requiereConfirmacion: true,
    })
  }

  opciones.push(
    programa.comodines > 0
      ? {
          id: 'imprevisto',
          texto: `Tuve un imprevisto, solicitar comodín · ${programa.comodines} ${programa.comodines === 1 ? 'disponible' : 'disponibles'}`,
          respuesta: `Gracias por avisar antes. Registré tu solicitud para usar un comodín: pagarías ${soles(programa.mitad)} esta semana y el resto se repartiría en ${COMODIN.repartirEn} cuotas de ${soles(programa.recargo)} adicionales. Un asesor de Millennium te confirmará hoy.`,
          acuerdo: `Solicitó usar un comodín: ${soles(programa.mitad)} esta semana y resto en ${COMODIN.repartirEn} cuotas`,
          requiereConfirmacion: true,
        }
      : {
          id: 'imprevisto',
          texto: 'Reportar un imprevisto',
          respuesta: `Gracias por avisar antes. Aún no tienes comodín, pues se gana con ${programa.proximoComodin} cuotas puntuales más, pero envié tu aviso a un asesor de Millennium para revisar alternativas hoy.`,
          acuerdo: 'Reportó un imprevisto antes del vencimiento, aún sin comodín disponible',
          requiereConfirmacion: true,
        },
  )

  if (codigos.includes('reprogramar_antes')) {
    opciones.push({
      id: 'mover',
      texto: 'Solicitar mover mi fecha unos días',
      respuesta: 'Registré tu solicitud para mover la fecha de pago. Un asesor de Millennium la revisará y te confirmará hoy para evitar que se registre como atraso.',
      acuerdo: 'Solicitó mover la fecha de pago',
      requiereConfirmacion: true,
    })
  }

  if (codigos.includes('taller_preventivo') || alerta.estado_gestion === 'VERIFICACION_OPERATIVA_TALLER') {
    opciones.push({
      id: 'taller',
      texto: 'Reportar vehículo en taller',
      respuesta: 'Gracias por avisar. Registré tu reporte de taller para que un asesor de Millennium revise tu caso, evalúe las opciones disponibles para tu cuota y te confirme hoy.',
      acuerdo: 'Reportó que el vehículo está en taller',
      requiereConfirmacion: true,
    })
  }

  if (codigos.includes('dia_fijo_pago')) {
    opciones.push({
      id: 'dia',
      texto: 'Solicitar día fijo de pago',
      respuesta: `Registré tu solicitud para fijar el ${dia} como tu día de pago, justo después de tu mejor jornada. Un asesor de Millennium la confirmará y desde entonces te recordaré ese día.`,
      acuerdo: `Solicitó fijar su día de pago el ${dia}`,
      requiereConfirmacion: true,
    })
  }

  opciones.push({
    id: 'persona',
    texto: 'Hablar con Rosa',
    respuesta: `Claro. Rosa te contactará ${alerta.momento_contacto ? alerta.momento_contacto.split(', ').slice(1).join(', ') || 'hoy' : 'hoy'}.`,
    acuerdo: 'Solicitó hablar con un asesor de Millennium',
    requiereConfirmacion: true,
  })

  return opciones
}

export const PREGUNTAS_SUGERIDAS = [
  '¿Cuánto pago y cuándo?',
  '¿Dónde pago?',
  '¿Cuántos comodines tengo?',
  '¿Cuándo será mío el vehículo?',
]
const MAX_PREGUNTAS = 2

// Respuestas simples con los datos reales de este conductor. Lo que no entiende pasa a la asesora.
function responder(pregunta, alerta) {
  const p = pregunta.toLowerCase()
  const e = estadoConductor(alerta)
  const vence = fechaCorta(alerta.fecha_esperada)
  const tiene = (...palabras) => palabras.some((w) => p.includes(w))

  if (tiene('comod', 'imprevist', 'emergencia')) {
    return e.comodines > 0
      ? `Tienes ${e.comodines} ${e.comodines === 1 ? 'comodín' : 'comodines'}. Si avisas antes del vencimiento y tu asesor lo confirma, esa semana pagas ${soles(e.mitad)} y el resto se reparte en ${COMODIN.repartirEn} cuotas.`
      : `Todavía no tienes comodín. Lo ganas al completar ${e.proximoComodin} cuotas puntuales más.`
  }
  if (tiene('dónde', 'donde', 'yape', 'plin', 'agente', 'cómo pago', 'como pago')) {
    return 'Puedes pagar por Yape, Plin o en cualquier agente. Usa tu código de contrato como referencia y el pago se registra solo.'
  }
  if (tiene('cuánto', 'cuanto', 'debo', 'monto', 'cuota', 'cuándo pago', 'cuando pago', 'vence', 'fecha')) {
    return `Tu cuota de esta semana es de ${soles(e.cuotaSemanal)} y vence el ${vence}. Si prefieres avanzar de a pocos, con ${soles(e.abonoDiario)} al día la completas.`
  }
  if (tiene('mía', 'mia', 'mío', 'mio', 'dueño', 'dueno', 'termino', 'falta', 'acabo')) {
    const mes = e.fechaDueno ? e.fechaDueno.toLocaleDateString('es-PE', { month: 'long', year: 'numeric' }) : 'pronto'
    return `Ya llevas ${Math.round(e.avance * 100)} % de tu vehículo. Si sigues puntual, será tuyo en ${mes}. Lo más cercano: ${e.siguiente ? `en ${e.faltan} cuotas alcanzas ${e.siguiente.titulo.charAt(0).toLowerCase() + e.siguiente.titulo.slice(1)}` : 'ya ganaste todos los premios'}.`
  }
  if (tiene('premio', 'tasa', 'racha', 'nivel', 'mantenimiento', 'lizzo', 'top', 'vip')) {
    if (e.nivel.numero === 0) {
      return 'Todavía no estás en un nivel de Lizzo+ por tu historial reciente. Al ponerte al día y encadenar cuotas puntuales puedes activar Lizzo+ Go.'
    }
    return `Estás en Lizzo+ ${e.nivel.nombre}. Si pagas a tiempo esta semana, ${e.ciclo.siPaga.tipo === 'sube' ? `subes a ${e.ciclo.siPaga.nombre}` : `te mantienes en ${e.ciclo.siPaga.nombre}`}. Llevas ${e.racha} cuotas puntuales seguidas. ${e.siguiente ? `Te faltan ${e.faltan} para ${e.siguiente.titulo.charAt(0).toLowerCase() + e.siguiente.titulo.slice(1)}.` : 'Ya ganaste todos los premios.'}`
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
    <div className="max-w-[88%] rounded-2xl rounded-tl-sm border border-tinta/10 bg-white px-3.5 py-3 shadow-sm">
      <div className="flex items-center gap-3">
        <button
          onClick={alternar}
          aria-label={sonando ? 'Detener audio' : 'Escuchar audio de Compa'}
          className="grid size-9 shrink-0 place-items-center rounded-full bg-marca text-white shadow-sm hover:bg-tinta"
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
              className={`w-[3px] rounded-full ${i % 4 === 0 ? 'bg-[#F6B51E]' : 'bg-marca/45'}`}
              style={{ height: h }}
              animate={sonando ? { scaleY: [1, 0.4, 1.2, 1] } : { scaleY: 1 }}
              transition={sonando ? { duration: 0.9, repeat: Infinity, delay: (i % 7) * 0.08 } : { duration: 0.2 }}
            />
          ))}
        </div>
      </div>
      <p className="mt-2.5 text-[13px] leading-relaxed text-tinta/85">{texto}</p>
    </div>
  )
}

const NOMBRES_MES = ['Hace dos meses', 'Mes pasado', 'Este mes']

function NivelLizzo({ e }) {
  const [abierto, setAbierto] = useState(false)
  const proximo = LIZZO[e.nivel.numero]

  return (
    <div className="rounded-2xl border border-tinta/10 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-niebla">Tu nivel en Lizzo+</p>
        <span className="flex gap-1" aria-label={`Nivel ${e.nivel.numero} de 3`}>
          {LIZZO.map((n) => (
            <span key={n.numero} className={`h-1.5 w-5 rounded-full ${n.numero <= e.nivel.numero ? 'bg-marca' : 'bg-marca-suave'}`} />
          ))}
        </span>
      </div>
      <div className="mt-0.5 flex items-baseline justify-between gap-2">
        <p className="font-display text-[22px] font-bold text-tinta">{e.nivel.nombre}</p>
        <span className="rounded-full bg-[#FEF6E7] px-2.5 py-0.5 text-[11px] font-semibold text-[#B54708]">
          {e.racha} {e.racha === 1 ? 'cuota puntual' : 'cuotas puntuales'}
        </span>
      </div>

      <div className="mt-2.5 grid grid-cols-3 gap-1.5 text-center" aria-label="Meses puntuales del ciclo">
        {e.ciclo.meses.map((m, i) => (
          <div
            key={i}
            className={`rounded-xl px-1.5 py-1.5 text-[10.5px] leading-tight ${
              m === true
                ? 'bg-[#E8F5EE] text-[#067647]'
                : m === false
                  ? 'bg-[#FFEDEB] text-[#8A1C12]'
                  : m === 'pendiente'
                    ? 'bg-marca-suave text-marca'
                    : 'bg-fondo text-niebla'
            }`}
          >
            <span className="block font-bold">
              {m === true ? 'Puntual' : m === false ? 'No puntual' : m === 'pendiente' ? 'En juego' : 'Sin datos'}
            </span>
            {NOMBRES_MES[i]}
          </div>
        ))}
      </div>

      <div className="mt-3 flex gap-1.5" aria-label="Últimas ocho cuotas">
        {e.ultimas.map((ok, i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full ${ok === null ? 'bg-fondo' : ok ? 'bg-[#067647]' : 'bg-[#FF6B5E]'}`} />
        ))}
      </div>
      <p className="mt-1.5 text-[11px] text-niebla">
        {e.racha} {e.racha === 1 ? 'cuota puntual seguida' : 'cuotas puntuales seguidas'}
      </p>

      {e.nivel.numero > 0 ? (
        <button
          onClick={() => setAbierto((v) => !v)}
          aria-expanded={abierto}
          className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-marca underline-offset-2 hover:underline"
        >
          {abierto ? 'Ocultar beneficios y acompañamiento' : `Ver beneficios ${e.nivel.nombre} y ayuda de Compa`}
        </button>
      ) : (
        <p className="mt-2.5 rounded-xl bg-fondo px-3 py-2 text-[11.5px] leading-snug text-niebla">
          Ponte al día con tus cuotas para activar los beneficios de Lizzo+ Go.
        </p>
      )}

      <AnimatePresence initial={false}>
        {abierto && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="mt-3 space-y-3 border-t border-tinta/10 pt-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-niebla">
                  Beneficios base de Lizzo+
                </p>
                <ul className="mt-1.5 space-y-1.5 text-xs text-tinta">
                  {e.nivel.beneficios.map((b) => (
                    <li key={b} className="flex items-start gap-1.5">
                      <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-[#067647]" aria-hidden="true" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl bg-fondo p-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-marca">
                  Acompañamiento de Compa
                </p>
                <ul className="mt-1.5 space-y-1.5 text-xs text-tinta">
                  {e.nivel.compa.map((b) => (
                    <li key={b} className="flex items-start gap-1.5">
                      <Sparkles className="mt-0.5 size-3.5 shrink-0 text-[#F6B51E]" aria-hidden="true" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {proximo && (
                <p className="rounded-xl bg-[#FEF6E7] px-2.5 py-2 text-[11.5px] leading-snug text-[#B54708]">
                  En {proximo.nombre} sumas:{' '}
                  {[...proximo.beneficios.filter((b) => !e.nivel.beneficios.includes(b)), ...proximo.compa]
                    .slice(0, 3)
                    .join(', ')
                    .toLowerCase()}
                  .
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function MiVehiculo({ alerta, frecuencia, onFrecuencia, guiaMvp, onCerrarGuia }) {
  const e = estadoConductor(alerta)
  const abonado = abonadoSemana(alerta, e)
  const mes = e.fechaDueno ? e.fechaDueno.toLocaleDateString('es-PE', { month: 'long', year: 'numeric' }) : 'pronto'
  const vence = new Date(`${alerta.fecha_esperada}T12:00:00`).toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric' })

  return (
    <div className="space-y-3 px-3 py-4">
      <FocoTutorial
        id="celular-meta-semanal"
        activo={guiaMvp?.ancla === 'celular-meta-semanal'}
        texto={guiaMvp?.guia}
        onCerrar={onCerrarGuia}
      >
        <div className="rounded-2xl bg-[linear-gradient(135deg,#070F3F_0%,#0B1FA0_68%,#1632C4_100%)] p-4 text-white shadow-sm">
        <p className="text-xs text-white/75">Tu meta de esta semana</p>
        <p className="mt-0.5 font-display text-[26px] font-bold leading-tight tabular-nums">
          {soles(abonado)} <span className="text-[17px] font-semibold text-white/75">de {soles(e.cuotaSemanal)}</span>
        </p>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-white/20">
          <motion.div
            className="h-full origin-left rounded-full bg-[#F6B51E]"
            style={{ width: `${Math.max(3, (abonado / e.cuotaSemanal) * 100)}%` }}
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
          />
        </div>
        <p className="mt-2.5 text-[12.5px] text-white/90">
          Vence el {vence}. Con {soles(e.abonoDiario)} al día la completas.
        </p>
        <p className="mt-3 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-[12.5px] leading-snug">
          {e.ciclo.enJuego ? (
            <>
              Esta cuota decide tu nivel: a tiempo,{' '}
              {e.ciclo.siPaga.tipo === 'sube' ? (
                <>
                  subes a <b>Lizzo+ {e.ciclo.siPaga.nombre}</b>
                </>
              ) : (
                <>
                  te mantienes en <b>Lizzo+ {e.ciclo.siPaga.nombre}</b>
                </>
              )}
              ; con atraso,{' '}
              {e.ciclo.siNoPaga.tipo === 'baja' ? (
                <>
                  bajas a <b>{e.ciclo.siNoPaga.nombre}</b>
                </>
              ) : (
                <>
                  te quedas en <b>{e.ciclo.siNoPaga.nombre}</b>
                </>
              )}
              .
            </>
          ) : (
            <>Pagándola a tiempo sigues sumando para tu nivel Lizzo+.</>
          )}
        </p>
        </div>
      </FocoTutorial>

      <NivelLizzo e={e} />

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-tinta/10 bg-white p-3.5 shadow-sm">
          <p className="text-[11px] font-medium text-niebla">Propiedad del vehículo</p>
          <p className="mt-0.5 font-display text-lg font-bold text-tinta tabular-nums">{Math.round(e.avance * 100)} % tuyo</p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-marca-suave">
            <motion.div
              className="h-full origin-left rounded-full bg-marca"
              style={{ width: `${Math.max(3, e.avance * 100)}%` }}
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ delay: 0.1, duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
            />
          </div>
          <p className="mt-2 text-[11px] leading-snug text-niebla">Fecha estimada de término: {mes}</p>
        </div>

        <div className="rounded-2xl border border-tinta/10 bg-white p-3.5 shadow-sm">
          <p className="text-[11px] font-medium text-niebla">Comodines disponibles</p>
          <p className="mt-0.5 font-display text-lg font-bold text-tinta tabular-nums">
            {e.comodines} de {COMODIN.maximo}
          </p>
          <p className="mt-2 text-[11px] leading-snug text-niebla">
            {e.comodines < COMODIN.maximo
              ? `Ganas otro con ${e.proximoComodin} cuotas puntuales más`
              : 'Tienes el máximo guardado'}
          </p>
        </div>
      </div>

      <button
        onClick={() => onFrecuencia(frecuencia === 'apagado' ? 'auto' : 'apagado')}
        className="mx-auto flex items-center gap-1.5 rounded-full border border-tinta/10 bg-white px-3.5 py-1.5 text-[11.5px] font-medium text-niebla shadow-sm hover:text-tinta"
      >
        {frecuencia === 'apagado' ? (
          <>
            <Bell className="size-3.5 text-marca" />
            Volver a recibir mensajes de avance
          </>
        ) : (
          <>
            <BellOff className="size-3.5 text-niebla" />
            Silenciar mensajes de avance
          </>
        )}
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
        className={`max-w-[85%] px-3.5 py-2.5 text-[13.5px] leading-snug shadow-sm ${
          esCompa
            ? 'rounded-2xl rounded-tl-sm border border-tinta/10 bg-white text-tinta'
            : 'rounded-2xl rounded-tr-sm bg-marca font-medium text-white'
        }`}
      >
        {children}
      </div>
    </motion.div>
  )
}

export default function CelularConductor({
  alertas,
  acuerdos,
  onAcuerdo,
  seleccionInicial,
  onCambiarCaso,
  pestanaInicial,
  guiaMvp,
  onCerrarGuia,
}) {
  const conMensaje = alertas.filter((a) => a.mensaje_conductor)
  const [clave, setClave] = useState(() =>
    conMensaje.some((a) => claveAlerta(a) === seleccionInicial)
      ? seleccionInicial
      : conMensaje[0] && claveAlerta(conMensaje[0]),
  )
  const alerta = conMensaje.find((a) => claveAlerta(a) === clave)
  const [conversacion, setConversacion] = useState([])
  const [escribiendo, setEscribiendo] = useState(false)
  const [pestana, setPestana] = useState(pestanaInicial || 'chat')
  const [preguntando, setPreguntando] = useState(false)
  const [frecuencias, setFrecuencias] = useState({})
  const [metas, setMetas] = useState({})
  const [hechas, setHechas] = useState(0)
  const [borrador, setBorrador] = useState('')
  const pantalla = useRef(null)

  useEffect(() => {
    if (clave) onCambiarCaso?.(clave)
    setConversacion([])
    setPestana(pestanaInicial || 'chat')
    setPreguntando(false)
    setHechas(0)
    setEscribiendo(true)
    const t = setTimeout(() => setEscribiendo(false), 900)
    return () => clearTimeout(t)
  }, [clave]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (pestanaInicial) setPestana(pestanaInicial)
  }, [pestanaInicial])

  useEffect(() => {
    pantalla.current?.scrollTo({ top: pantalla.current.scrollHeight, behavior: 'smooth' })
  }, [conversacion, escribiendo])

  if (!alerta) {
    return (
      <div className="rounded-3xl border border-tinta/10 bg-white p-8 text-center text-niebla">
        No hay contratos con mensaje para el conductor esta semana.
      </div>
    )
  }

  const estado = estadoConductor(alerta)
  const codigosPrev = codigosPrevencionDe(alerta)
  const senalesActivas = codigosPrev
    .map((c) => ETIQUETAS_PREVENCION[c])
    .filter(Boolean)

  // Diario solo para quien tiene alcancía activa o está a punto de un premio; el resto, semanal.
  const sugerida = String(acuerdos[clave] || '').includes('alcancía') || estado.faltan <= 2 ? 'diario' : 'semanal'
  const elegidaFrecuencia = frecuencias[clave]
  const frecuencia = elegidaFrecuencia === 'apagado' ? 'apagado' : sugerida
  const frases = frasesDelDia(alerta)
  const frase = frases[new Date().getDate() % frases.length]
  const opciones = [...opcionesPara(alerta)]
  opciones.splice(opciones.length - 1, 0, { id: 'pregunta', texto: 'Tengo una pregunta' })
  const elegida = conversacion.length > 0 && !preguntando

  const probPorc = Math.round((alerta.probabilidad_atraso ?? 0) * 100)
  const colorNivel = COLOR_NIVEL[alerta.nivel] || 'var(--color-niebla)'

  let resumenCiclo = 'Esta cuota suma para avanzar en su nivel Lizzo+.'
  if (estado.ciclo.enJuego) {
    const accionSiPaga =
      estado.ciclo.siPaga.tipo === 'sube'
        ? `sube a ${estado.ciclo.siPaga.nombre}`
        : `mantiene ${estado.ciclo.siPaga.nombre}`
    const accionSiNoPaga =
      estado.ciclo.siNoPaga.tipo === 'baja'
        ? `baja a ${estado.ciclo.siNoPaga.nombre}`
        : `permanece en ${estado.ciclo.siNoPaga.nombre}`
    resumenCiclo = `Cuota decisiva: si paga a tiempo ${accionSiPaga}; si se atrasa, ${accionSiNoPaga}.`
  }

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
      setConversacion((c) => [
        ...c,
        {
          de: 'compa',
          texto: (respuesta ?? 'Esa pregunta se la paso a Rosa para que te responda bien. Te escribe hoy.') + extra,
        },
      ])
      if (!respuesta) onAcuerdo(clave, `Hizo una pregunta para la asesora: "${limpio.slice(0, 80)}"`)
    }, 900)
  }

  function elegir(opcion) {
    if (opcion.id === 'pregunta') {
      setPreguntando(true)
      setConversacion([
        {
          de: 'compa',
          texto: `Claro, pregúntame. Puedo responderte hasta ${MAX_PREGUNTAS} preguntas sobre tu cuota, tus pagos o tu vehículo.`,
        },
      ])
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

  function reiniciarConversacion() {
    setConversacion([])
    setPreguntando(false)
    setHechas(0)
    onAcuerdo(clave, null)
  }

  return (
    <section aria-labelledby="titulo-celular" className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.1fr)_auto]">
      {/* Columna izquierda: vista del analista */}
      <div className="space-y-5">
        <div className="overflow-hidden rounded-3xl border border-tinta/10 bg-white shadow-[0_18px_45px_-30px_rgba(7,15,63,.22)]">
          <div className="h-1.5 w-full bg-gradient-to-r from-[#070F3F] via-[#0B1FA0] to-[#F6B51E]" />
          <div className="p-6 sm:p-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-marca/15 bg-marca-suave px-3 py-1 text-xs font-semibold text-marca">
              <Smartphone className="size-3.5" />
              Simulación del canal tras aprobación en Casos
            </div>
            <h1 id="titulo-celular" className="mt-3 font-display text-2xl font-bold leading-tight text-tinta sm:text-3xl">
              Así recibe Compa el conductor en su celular
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-niebla">
              Cuando el analista aprueba un caso en Casos, el conductor puede recibir el mensaje por la aplicación de
              Lizzo o por WhatsApp: un audio firmado por su asesora junto con opciones rápidas ajustadas a su contrato.
              Toda solicitud especial queda pendiente de confirmación por el asesor de Millennium.
            </p>

            <div className="mt-6">
              <label htmlFor="conductor" className="block text-xs font-semibold text-niebla">
                Seleccionar cliente aprobado
              </label>
              <select
                id="conductor"
                value={clave}
                onChange={(e) => setClave(e.target.value)}
                className="mt-1.5 w-full rounded-2xl border border-marca/20 bg-marca-suave/35 px-4 py-3 text-sm font-semibold text-tinta outline-none transition-colors focus:border-marca focus:bg-white focus:ring-2 focus:ring-[#F6B51E]/45"
              >
                {conMensaje.map((a) => (
                  <option key={claveAlerta(a)} value={claveAlerta(a)}>
                    {a.codigo_cliente || 'Cliente sin código'} · {a.gestion} · {Math.round((a.probabilidad_atraso ?? 0) * 100)} %
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Tarjeta de contexto rápido del cliente elegido */}
        <div className="rounded-3xl border border-tinta/10 bg-white p-6 shadow-[0_18px_45px_-30px_rgba(7,15,63,.22)]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-niebla">Contexto operativo del caso</p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <h2 className="font-display text-xl font-bold text-tinta">
                  {alerta.codigo_cliente || 'Cliente sin código'}
                </h2>
                <span className="rounded-full border border-[#F6B51E]/40 bg-[#FEF6E7] px-2.5 py-0.5 text-[11px] font-bold text-[#B54708]">
                  Cliente activo
                </span>
              </div>
            </div>
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
              style={{
                color: colorNivel,
                background: `color-mix(in srgb, ${colorNivel} 14%, transparent)`,
              }}
            >
              <span className="size-1.5 rounded-full" style={{ background: colorNivel }} />
              Riesgo {alerta.nivel?.toLowerCase() || 'moderado'} · {probPorc} %
            </span>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-marca/15 bg-marca-suave/65 p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-marca">
                <ShieldAlert className="size-3.5 text-marca" />
                Acción de gestión sugerida
              </p>
              <p className="mt-1 text-sm font-semibold text-tinta">{alerta.gestion || 'Seguimiento preventivo'}</p>
            </div>

            <div className="rounded-2xl border border-[#F6B51E]/35 bg-[#FEF6E7]/85 p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-[#B54708]">
                <Clock className="size-3.5 text-[#B54708]" />
                Ventana sugerida de contacto
              </p>
              <p className="mt-1 text-sm font-semibold text-tinta">
                {alerta.momento_contacto || 'Hoy según disponibilidad'}
              </p>
            </div>
          </div>

          {(() => {
            const est = ESTILOS_NIVEL_LIZZO[estado.nivel.numero] ?? ESTILOS_NIVEL_LIZZO[0]
            return (
              <div className={`relative mt-3 overflow-hidden rounded-2xl p-4 ${est.caja}`}>
                {est.brillo && (
                  <div
                    aria-hidden
                    className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,rgba(255,255,255,0)_18%,rgba(255,255,255,0.34)_46%,rgba(255,255,255,0.08)_54%,rgba(255,255,255,0)_78%)]"
                  />
                )}
                <div className="relative flex flex-wrap items-center justify-between gap-2">
                  <p className={`flex items-center gap-1.5 text-xs font-semibold ${est.titulo}`}>
                    <Award className="size-4" />
                    {estado.nivel.numero === 0
                      ? 'Nivel estimado en Lizzo+: Sin nivel'
                      : `Nivel estimado en Lizzo+: ${estado.nivel.nombre}`}
                  </p>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${est.pildora}`}>
                    Racha: {estado.racha} {estado.racha === 1 ? 'cuota puntual' : 'cuotas puntuales'}
                  </span>
                </div>
                <p className={`relative mt-1.5 text-xs leading-relaxed ${est.detalle}`}>
                  {estado.nivel.numero === 0
                    ? 'No aplica a beneficios Lizzo+ por historial de mora o riesgo alto.'
                    : resumenCiclo}
                </p>
              </div>
            )
          })()}

          <div className="mt-4">
            <p className="text-xs font-medium text-niebla">Señales preventivas activas en el teléfono</p>
            {senalesActivas.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-2">
                {senalesActivas.map((etiqueta) => (
                  <span
                    key={etiqueta}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#067647]/20 bg-[#E8F5EE] px-3 py-1 text-xs font-semibold text-[#067647]"
                  >
                    <CheckCircle2 className="size-3.5" />
                    {etiqueta}
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-1.5 text-xs text-niebla">
                Sin señales preventivas adicionales activas; se muestran las opciones estándar de pago e imprevisto.
              </p>
            )}
          </div>
        </div>

        {/* Tarjeta Lo que ve el analista */}
        <div className="rounded-3xl border border-tinta/10 bg-white p-6 shadow-[0_18px_45px_-30px_rgba(7,15,63,.22)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-2 text-sm font-bold text-tinta">
              <UserCheck className="size-4 text-marca" />
              Lo que ve el analista
            </p>
            {acuerdos[clave] ? (
              <span className="rounded-full bg-[#E8F5EE] px-2.5 py-0.5 text-[11px] font-semibold text-[#067647]">
                Respuesta registrada en vivo
              </span>
            ) : (
              <span className="rounded-full border border-[#F6B51E]/35 bg-[#FEF6E7] px-2.5 py-0.5 text-[11px] font-semibold text-[#B54708]">
                Esperando respuesta
              </span>
            )}
          </div>

          {acuerdos[clave] ? (
            <div className="mt-4 space-y-3">
              <div className="rounded-2xl border border-[#067647]/20 bg-[#E8F5EE]/70 p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#067647]">
                  Solicitud del conductor
                </p>
                <p className="mt-1 text-sm font-semibold text-tinta">{acuerdos[clave]}</p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl bg-fondo/80 p-3.5">
                  <p className="text-[11px] font-medium text-niebla">Estado en cartera</p>
                  <p className="mt-1 text-xs font-semibold text-tinta">Pendiente de confirmación</p>
                </div>
                <div className="rounded-2xl bg-fondo/80 p-3.5">
                  <p className="text-[11px] font-medium text-niebla">Responsable siguiente</p>
                  <p className="mt-1 text-xs font-semibold text-tinta">Asesor de Millennium</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-4 rounded-2xl bg-fondo/80 p-4">
              <p className="text-xs font-semibold text-tinta">Sin respuesta registrada todavía</p>
              <p className="mt-1 text-xs leading-relaxed text-niebla">
                Elige una opción en el celular para simular cómo regresa la solicitud al panel del analista.
              </p>
            </div>
          )}

          {(elegida || preguntando) && (
            <div className="mt-4">
              <InteractiveHoverButton
                onClick={reiniciarConversacion}
                className="w-auto min-w-[250px] px-7 py-2.5 text-sm"
              >
                <span className="inline-flex items-center gap-2 whitespace-nowrap">
                  <RotateCcw className="size-4 shrink-0" />
                  <span>Reiniciar la conversación</span>
                </span>
              </InteractiveHoverButton>
            </div>
          )}
        </div>
      </div>

      {/* Columna derecha: teléfono simulado */}
      <div className="mx-auto w-[22.5rem] max-w-full rounded-[2.8rem] bg-[#0A1430] p-3 shadow-[0_30px_80px_-20px_rgba(7,15,63,.45)] ring-1 ring-tinta/15">
        <div className="relative flex h-[41rem] flex-col overflow-hidden rounded-[2.2rem] bg-fondo">
          <div className="absolute top-2 left-1/2 z-10 h-6 w-28 -translate-x-1/2 rounded-full bg-[#0A1430]" />
          <header className="flex items-center gap-3 bg-[#070F3F] px-4 pt-10 pb-3 text-white">
            <span className="relative grid size-10 place-items-center rounded-full bg-[#F6B51E] font-bold text-tinta">
              R
              <span className="absolute -right-1 -bottom-1 grid size-5 place-items-center rounded-full bg-white shadow-sm">
                <Mascota estado="tranquilo" tamano={16} />
              </span>
            </span>
            <div>
              <p className="font-semibold leading-tight">Rosa, Millennium</p>
              <p className="text-xs text-[#85C8FF]">{escribiendo ? 'escribiendo…' : 'Tu asesora, con ayuda de Compa'}</p>
            </div>
          </header>

          <nav className="flex bg-[#0B1FA0] px-3 text-[13px] font-semibold text-white/70" aria-label="Pantallas del conductor">
            {[
              ['chat', 'Mensajes'],
              ['vehiculo', 'Mi vehículo'],
              ['metas', 'Metas'],
            ].map(([id, nombre]) => (
              <button
                key={id}
                onClick={() => setPestana(id)}
                aria-pressed={pestana === id}
                className={`relative flex-1 py-2.5 ${pestana === id ? 'text-white' : 'hover:text-white/90'}`}
              >
                {nombre}
                {pestana === id && (
                  <motion.span
                    layoutId="pestana-celular"
                    className="absolute inset-x-3 bottom-0 h-[3px] rounded-t bg-[#F6B51E]"
                    transition={{ type: 'spring', duration: 0.35, bounce: 0.15 }}
                  />
                )}
              </button>
            ))}
          </nav>

          {pestana === 'metas' ? (
            <motion.div
              key="metas"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.16 }}
              className="flex-1 overflow-y-auto"
            >
              <MetasConductor
                metas={metas[clave] ?? []}
                onCambiar={(lista) => setMetas((x) => ({ ...x, [clave]: lista }))}
                cuotaCubierta={abonadoSemana(alerta) >= estado.cuotaSemanal}
                puntaje={puntajeCompa(alerta, metas[clave] ?? [])}
              />
            </motion.div>
          ) : pestana === 'vehiculo' ? (
            <motion.div
              key="vehiculo"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.16 }}
              className="flex-1 overflow-y-auto"
            >
              <MiVehiculo
                alerta={alerta}
                frecuencia={frecuencia}
                onFrecuencia={(f) => setFrecuencias((x) => ({ ...x, [clave]: f }))}
                guiaMvp={guiaMvp}
                onCerrarGuia={onCerrarGuia}
              />
            </motion.div>
          ) : (
            <>
              <div
                ref={pantalla}
                className="flex-1 space-y-2.5 overflow-y-auto px-3 py-4"
                style={{
                  backgroundImage: 'radial-gradient(rgba(19,35,63,.06) 1px, transparent 1px)',
                  backgroundSize: '16px 16px',
                }}
              >
                <p className="mx-auto w-fit rounded-full border border-tinta/10 bg-white/90 px-3 py-0.5 text-[11px] font-medium text-niebla">
                  Hoy
                </p>
                {frecuencia !== 'apagado' && (
                  <p className="mx-auto max-w-[90%] rounded-xl border border-[#F6B51E]/40 bg-[#FEF6E7] px-3 py-2 text-center text-[12px] font-medium leading-snug text-tinta shadow-xs">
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
                  <Burbuja key={i} de={m.de}>
                    {m.texto}
                  </Burbuja>
                ))}
                {escribiendo && (
                  <div className="flex gap-1 px-2 py-1" aria-label="Compa está escribiendo">
                    {[0, 1, 2].map((i) => (
                      <motion.span
                        key={i}
                        className="size-2 rounded-full bg-niebla"
                        animate={{ y: [0, -4, 0] }}
                        transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15 }}
                      />
                    ))}
                  </div>
                )}
              </div>

              {!elegida && !escribiendo && !preguntando && (
                <div className="max-h-56 space-y-1.5 overflow-y-auto border-t border-tinta/10 bg-white/95 p-3">
                  {opciones.map((o, i) => (
                    <motion.div
                      key={o.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        delay: [0, 0.04, 0.07, 0.1, 0.12, 0.14, 0.16, 0.18][i] ?? 0.18,
                        duration: 0.22,
                        ease: [0.23, 1, 0.32, 1],
                      }}
                    >
                      <InteractiveHoverButton
                        onClick={() => elegir(o)}
                        className="w-full rounded-xl px-3 py-2.5 text-sm font-semibold"
                      >
                        {o.texto}
                      </InteractiveHoverButton>
                    </motion.div>
                  ))}
                </div>
              )}

              {preguntando && !escribiendo && (
                <div className="space-y-2 border-t border-tinta/10 bg-white/95 p-3">
                  {hechas < MAX_PREGUNTAS ? (
                    <>
                      <div className="flex flex-wrap gap-1.5">
                        {PREGUNTAS_SUGERIDAS.map((q) => (
                          <button
                            key={q}
                            onClick={() => preguntar(q)}
                            className="rounded-full bg-marca-suave px-3 py-1.5 text-[12px] font-semibold text-marca hover:bg-[#D6E2FF]"
                          >
                            {q}
                          </button>
                        ))}
                      </div>
                      <form
                        onSubmit={(ev) => {
                          ev.preventDefault()
                          preguntar(borrador)
                        }}
                        className="flex gap-2"
                      >
                        <input
                          value={borrador}
                          onChange={(ev) => setBorrador(ev.target.value)}
                          maxLength={120}
                          placeholder={`Escribe tu pregunta, quedan ${MAX_PREGUNTAS - hechas} de ${MAX_PREGUNTAS}`}
                          className="min-w-0 flex-1 rounded-full bg-fondo px-3.5 py-2 text-[13px] text-tinta outline-none focus:ring-2 focus:ring-[#85C8FF]"
                        />
                        <button
                          type="submit"
                          aria-label="Enviar pregunta"
                          className="grid size-9 shrink-0 place-items-center rounded-full bg-marca text-white"
                        >
                          <Send className="size-4" />
                        </button>
                      </form>
                    </>
                  ) : (
                    <InteractiveHoverButton
                      onClick={() => {
                        setPreguntando(false)
                        elegir(opciones.find((o) => o.id === 'persona'))
                      }}
                      className="flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold"
                    >
                      <MessageSquare className="size-4" />
                      Hablar con Rosa
                    </InteractiveHoverButton>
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
