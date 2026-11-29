import { motion } from 'motion/react'

// Compa: un casco de moto amarillo taxi con visor y antena de radar.
// estado: 'tranquilo' | 'pensando' | 'preocupado' | 'feliz'

function Ojos({ estado }) {
  if (estado === 'feliz') {
    return (
      <g stroke="#EAF0FF" strokeWidth="4.5" strokeLinecap="round" fill="none">
        <path d="M42 58 q6 -7 12 0" />
        <path d="M66 58 q6 -7 12 0" />
      </g>
    )
  }
  const parpadeo = {
    animate: { scaleY: [1, 1, 0.1, 1] },
    transition: { duration: 4.2, times: [0, 0.92, 0.95, 1], repeat: Infinity, ease: 'easeInOut' },
    style: { transformBox: 'fill-box', transformOrigin: 'center' },
  }
  if (estado === 'pensando') {
    return (
      <g fill="#EAF0FF">
        <motion.ellipse cx="49" cy="55" rx="5" ry="6.5" {...parpadeo} />
        <motion.ellipse cx="73" cy="55" rx="5" ry="6.5" {...parpadeo} />
        <circle cx="51" cy="52.5" r="2" fill="#0E1B3D" />
        <circle cx="75" cy="52.5" r="2" fill="#0E1B3D" />
      </g>
    )
  }
  const grande = estado === 'preocupado'
  return (
    <g>
      {grande && (
        <g stroke="#EAF0FF" strokeWidth="3" strokeLinecap="round">
          <path d="M41 44 l11 3" />
          <path d="M79 44 l-11 3" />
        </g>
      )}
      <g fill="#EAF0FF">
        <motion.ellipse cx="48" cy="57" rx={grande ? 6.5 : 5.5} ry={grande ? 7.5 : 6.5} {...parpadeo} />
        <motion.ellipse cx="72" cy="57" rx={grande ? 6.5 : 5.5} ry={grande ? 7.5 : 6.5} {...parpadeo} />
      </g>
      <circle cx="49.5" cy="55" r="1.8" fill="#0E1B3D" />
      <circle cx="73.5" cy="55" r="1.8" fill="#0E1B3D" />
    </g>
  )
}

function Boca({ estado }) {
  const trazos = {
    feliz: 'M50 86 q10 9 20 0',
    tranquilo: 'M52 87 q8 5 16 0',
    pensando: 'M54 88 h12',
    preocupado: 'M52 90 q8 -5 16 0',
  }
  return <path d={trazos[estado]} stroke="#0E1B3D" strokeWidth="3.5" strokeLinecap="round" fill="none" />
}

export default function Mascota({ estado = 'tranquilo', tamano = 96, flotar = false, className = '' }) {
  return (
    <motion.svg
      viewBox="0 0 120 120"
      width={tamano}
      height={tamano}
      className={className}
      role="img"
      aria-label={`Compa, ${estado}`}
      animate={flotar ? { y: [0, -4, 0] } : undefined}
      transition={flotar ? { duration: 3.2, repeat: Infinity, ease: 'easeInOut' } : undefined}
    >
      <defs>
        <linearGradient id="casco" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFE27A" />
          <stop offset="60%" stopColor="#FFD23F" />
          <stop offset="100%" stopColor="#F2B705" />
        </linearGradient>
        <linearGradient id="visor" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#24408F" />
          <stop offset="100%" stopColor="#0E1B3D" />
        </linearGradient>
      </defs>

      {/* antena de radar */}
      <line x1="60" y1="14" x2="60" y2="26" stroke="#0E1B3D" strokeWidth="3" strokeLinecap="round" />
      <circle cx="60" cy="11" r="5" fill="#3DD6B5" />
      <motion.circle
        cx="60" cy="11" r="5" fill="none" stroke="#3DD6B5" strokeWidth="2"
        animate={{ r: [5, 13], opacity: [0.8, 0] }}
        transition={{ duration: 1.8, repeat: Infinity, ease: 'easeOut' }}
      />

      {/* casco */}
      <path d="M18 66 C18 38 36 22 60 22 C84 22 102 38 102 66 L102 84 C102 98 92 106 78 106 L42 106 C28 106 18 98 18 84 Z" fill="url(#casco)" stroke="#0E1B3D" strokeWidth="3" />
      <path d="M60 23 L60 40" stroke="#0E1B3D" strokeWidth="5" strokeLinecap="round" opacity=".85" />
      {/* visor */}
      <rect x="30" y="40" width="60" height="34" rx="15" fill="url(#visor)" stroke="#0E1B3D" strokeWidth="3" />
      <path d="M38 46 q10 -4 22 -2" stroke="rgba(255,255,255,.35)" strokeWidth="3" strokeLinecap="round" fill="none" />
      <Ojos estado={estado} />
      {/* mejillas */}
      {(estado === 'feliz' || estado === 'tranquilo') && (
        <g fill="#FF6B6B" opacity=".55">
          <ellipse cx="36" cy="86" rx="5" ry="3" />
          <ellipse cx="84" cy="86" rx="5" ry="3" />
        </g>
      )}
      <Boca estado={estado} />
    </motion.svg>
  )
}

export function estadoPorCuadrante(cuadrante) {
  return { crisis: 'preocupado', costando: 'pensando', prioriza: 'pensando', leve: 'tranquilo' }[cuadrante] ?? 'tranquilo'
}
