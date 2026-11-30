import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { cn } from '@/lib/utils'

// Compa, el asesor ilustrado. Cada estado de la interfaz tiene su cara; al cambiar de estado la
// nueva cara entra con un fundido corto y un leve desenfoque, para que se lea como un gesto y no
// como un cambio de foto. Con `vivo`, Compa guiña un ojo de vez en cuando mientras está tranquilo.

const archivos = import.meta.glob('../assets/compa/*.webp', { eager: true, import: 'default' })
const CARAS = Object.fromEntries(Object.entries(archivos).map(([ruta, url]) => [ruta.split('/').pop().replace('.webp', ''), url]))

// Estados de siempre (los que ya usaba la web) apuntan a su cara.
const ALIAS = { tranquilo: 'sonriente', pensando: 'pensativo' }

const NOMBRES = {
  sonriente: 'sonriendo',
  feliz: 'feliz',
  pensativo: 'pensando',
  preocupado: 'preocupado',
  idea: 'con una idea',
  guinando: 'guiñando un ojo',
  emocionado: 'emocionado',
  confiado: 'confiado',
  sorprendido: 'sorprendido',
  triste: 'triste',
  cansado: 'cansado',
  confundido: 'confundido',
  riendo: 'riendo',
  presentando: 'presentando',
  principal: 'saludando',
}

// Se precargan todas una sola vez: así el cambio de cara nunca muestra un hueco mientras descarga.
let precargadas = false
function precargar() {
  if (precargadas || typeof Image === 'undefined') return
  precargadas = true
  Object.values(CARAS).forEach((url) => {
    const img = new Image()
    img.src = url
  })
}

const SALIDA = [0.23, 1, 0.32, 1]

export default function Mascota({ estado = 'tranquilo', tamano = 96, className = '', vivo = false }) {
  const reducido = useReducedMotion()
  const [guino, setGuino] = useState(false)
  const base = CARAS[ALIAS[estado] ?? estado] ? (ALIAS[estado] ?? estado) : 'sonriente'

  useEffect(precargar, [])

  // Un guiño cada 7 a 14 segundos, solo en reposo y nunca con movimiento reducido.
  useEffect(() => {
    if (!vivo || reducido || base !== 'sonriente') return undefined
    let espera
    let vuelta
    const programar = () => {
      espera = setTimeout(() => {
        setGuino(true)
        vuelta = setTimeout(() => {
          setGuino(false)
          programar()
        }, 1100)
      }, 7000 + Math.random() * 7000)
    }
    programar()
    return () => {
      clearTimeout(espera)
      clearTimeout(vuelta)
      setGuino(false)
    }
  }, [vivo, reducido, base])

  const cara = guino ? 'guinando' : base
  const pequeno = tamano < 32

  return (
    <span
      role="img"
      aria-label={`Compa, ${NOMBRES[cara] ?? cara}`}
      style={{ width: tamano, height: tamano }}
      className={cn(
        'relative inline-block shrink-0 overflow-hidden rounded-full bg-[#DCE9FB]',
        !pequeno && 'ring-2 ring-white shadow-[0_8px_18px_-10px_rgba(7,15,63,.55)]',
        className,
      )}
    >
      <AnimatePresence initial={false}>
        <motion.img
          key={cara}
          src={CARAS[cara]}
          alt=""
          draggable={false}
          initial={reducido ? { opacity: 0 } : { opacity: 0, scale: 0.94, filter: 'blur(2px)' }}
          animate={{ opacity: 1, scale: 1, filter: 'blur(0px)', transition: { duration: reducido ? 0.12 : 0.24, ease: SALIDA } }}
          exit={{ opacity: 0, transition: { duration: 0.16, ease: SALIDA } }}
          className="absolute inset-0 size-full scale-[1.04] object-cover select-none"
        />
      </AnimatePresence>
    </span>
  )
}

export function estadoPorCuadrante(cuadrante) {
  return { crisis: 'preocupado', costando: 'pensando', prioriza: 'pensando', leve: 'tranquilo' }[cuadrante] ?? 'tranquilo'
}
