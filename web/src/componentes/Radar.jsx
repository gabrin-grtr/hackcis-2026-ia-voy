import { useMemo, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { CUADRANTES, claveAlerta, cuadranteDe } from './comunes.jsx'

const C = 200
const R = 186
const ENTRADA = 2.4
const VUELTA = 7

// Colores pensados para leerse sobre el disco azul tinta (el mismo de la portada).
export const COLOR_RADAR = {
  'Crítico': '#FF6B5E',
  Alto: '#FFB547',
  Preventivo: '#3DDC97',
  Moderado: '#9AA6C8',
  Bajo: '#9AA6C8',
}
const CERRADO = '#7D88AD'

// Ángulos en grados (0 = derecha, sentido horario porque el eje y crece hacia abajo).
const SECTORES = {
  crisis: [-90, 0],
  prioriza: [0, 90],
  leve: [90, 180],
  costando: [180, 270],
}
const TINTE = { crisis: '#FF6B5E', costando: '#FFB547', prioriza: '#85C8FF', leve: '#3DDC97' }

function hash(texto) {
  let h = 2166136261
  for (const c of texto) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return (h >>> 0) / 4294967295
}

function sector(desde, hasta, radio) {
  const a = (desde * Math.PI) / 180
  const b = (hasta * Math.PI) / 180
  return `M ${C} ${C} L ${C + radio * Math.cos(a)} ${C + radio * Math.sin(a)} A ${radio} ${radio} 0 0 1 ${C + radio * Math.cos(b)} ${C + radio * Math.sin(b)} Z`
}

// El radio depende del puesto en la cola, no de la probabilidad exacta: así los contratos con
// probabilidades parecidas no se amontonan y el más riesgoso queda en el centro.
const radioDe = (fraccionPuesto) => 30 + Math.sqrt(fraccionPuesto) * (R - 44)

export default function Radar({ alertas, seleccion, seguimiento = {}, onSeleccionar }) {
  const [encima, setEncima] = useState(null)
  const reducido = useReducedMotion()

  const { puntos, anillos } = useMemo(() => {
    if (!alertas.length) return { puntos: [], anillos: [] }
    const orden = [...alertas].sort((a, b) => b.probabilidad_atraso - a.probabilidad_atraso)
    const puesto = new Map(orden.map((a, i) => [claveAlerta(a), i]))
    const total = Math.max(1, alertas.length - 1)
    const lista = alertas.map((a) => {
      const [desde, hasta] = SECTORES[cuadranteDe(a)]
      const grados = desde + 9 + hash(claveAlerta(a)) * (hasta - desde - 18)
      const i = puesto.get(claveAlerta(a))
      const r = radioDe(i / total)
      const rad = (grados * Math.PI) / 180
      const desdeArriba = (((grados + 90) % 360) + 360) % 360
      return { alerta: a, clave: claveAlerta(a), puesto: i, x: C + r * Math.cos(rad), y: C + r * Math.sin(rad), retraso: (desdeArriba / 360) * ENTRADA }
    })
    // Cada anillo se rotula con la probabilidad del contrato que cae en esa distancia.
    const marcas = [0.12, 0.4, 0.75].map((f) => {
      const i = Math.round(f * total)
      return { r: radioDe(i / total), prob: Math.round(orden[i].probabilidad_atraso * 100) }
    })
    return { puntos: lista.sort((a, b) => b.puesto - a.puesto), anillos: marcas }
  }, [alertas])

  const conteo = useMemo(() => {
    const c = { costando: 0, crisis: 0, leve: 0, prioriza: 0 }
    alertas.forEach((a) => (c[cuadranteDe(a)] += 1))
    return c
  }, [alertas])

  const etiqueta = (clave, posicion) => (
    <div className={`absolute ${posicion} max-w-[8.5rem] leading-tight sm:max-w-[11rem]`}>
      <span className="block font-display text-3xl font-semibold text-white">{conteo[clave]}</span>
      <span className="block text-xs font-semibold text-white sm:text-sm">{CUADRANTES[clave].titulo}</span>
      <span className="hidden text-xs text-white/60 sm:block">{CUADRANTES[clave].detalle}</span>
    </div>
  )

  const ticks = Array.from({ length: 72 }, (_, i) => i * 5)

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[33rem]">
      {etiqueta('costando', 'left-0 top-0')}
      {etiqueta('crisis', 'right-0 top-0 text-right')}
      {etiqueta('leve', 'bottom-0 left-0')}
      {etiqueta('prioriza', 'bottom-0 right-0 text-right')}

      <svg viewBox="0 0 400 400" className="absolute inset-[15%] h-[70%] w-[70%] overflow-visible sm:inset-[9%] sm:h-[82%] sm:w-[82%]" role="group"
        aria-label="Radar de riesgo: mientras más cerca del centro, mayor probabilidad de atraso">
        <defs>
          <radialGradient id="disco" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#1B2770" />
            <stop offset="60%" stopColor="#0E1650" />
            <stop offset="100%" stopColor="#080F3A" />
          </radialGradient>
          <linearGradient id="haz" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#F6B51E" stopOpacity="0" />
            <stop offset="100%" stopColor="#F6B51E" stopOpacity=".26" />
          </linearGradient>
          <clipPath id="recorte"><circle cx={C} cy={C} r={R} /></clipPath>
        </defs>

        {/* Disco y sectores */}
        <circle cx={C} cy={C} r={R + 8} fill="none" stroke="#FFFFFF" strokeOpacity=".12" strokeWidth="1" />
        <circle cx={C} cy={C} r={R} fill="url(#disco)" />
        {Object.entries(SECTORES).map(([clave, [desde, hasta]]) => (
          <path key={clave} d={sector(desde, hasta, R)} fill={TINTE[clave]} opacity={clave === 'crisis' ? 0.12 : 0.05} />
        ))}

        {/* Marcas del borde, como un radar de verdad */}
        {ticks.map((g) => {
          const a = (g * Math.PI) / 180
          const largo = g % 30 === 0 ? 9 : 4
          return (
            <line key={g} x1={C + R * Math.cos(a)} y1={C + R * Math.sin(a)} x2={C + (R - largo) * Math.cos(a)} y2={C + (R - largo) * Math.sin(a)}
              stroke="#FFFFFF" strokeOpacity={g % 30 === 0 ? 0.45 : 0.18} />
          )
        })}

        {/* Anillos rotulados con el riesgo que representan */}
        {anillos.map((a) => (
          <g key={a.r}>
            <circle cx={C} cy={C} r={a.r} fill="none" stroke="#FFFFFF" strokeOpacity=".2" strokeDasharray="2 4" />
            <rect x={C - a.r - 15} y={C - 7.5} width="30" height="15" rx="7.5" fill="#080F3A" stroke="#FFFFFF" strokeOpacity=".14" />
            <text x={C - a.r} y={C + 3.5} textAnchor="middle" className="fill-white/80 text-[9.5px] font-semibold">{a.prob} %</text>
          </g>
        ))}
        <line x1={C} y1={C - R} x2={C} y2={C + R} stroke="#FFFFFF" strokeOpacity=".14" />
        <line x1={C - R} y1={C} x2={C + R} y2={C} stroke="#FFFFFF" strokeOpacity=".14" />

        {/* Barrido: una vuelta de entrada y luego un giro lento */}
        {!reducido && (
          <g clipPath="url(#recorte)" pointerEvents="none">
            <g>
              <animateTransform attributeName="transform" type="rotate" from={`-90 ${C} ${C}`} to={`270 ${C} ${C}`} dur={`${VUELTA}s`} repeatCount="indefinite" />
              <path d={`M ${C} ${C} L ${C + R} ${C} A ${R} ${R} 0 0 0 ${C + R * Math.cos(-0.7)} ${C + R * Math.sin(-0.7)} Z`} fill="url(#haz)" />
              <line x1={C} y1={C} x2={C + R} y2={C} stroke="#F6B51E" strokeWidth="1.6" strokeOpacity=".85" />
            </g>
          </g>
        )}

        {/* Centro */}
        <circle cx={C} cy={C} r="4" fill="#FF6B5E" />
        <circle cx={C} cy={C} r="9" fill="none" stroke="#FF6B5E" strokeOpacity=".5" />

        {puntos.map((p) => {
          const activo = seleccion === p.clave
          const estadoCaso = seguimiento[p.clave]?.estado ?? 'pendiente'
          const cerrado = estadoCaso === 'cerrado'
          const color = cerrado ? CERRADO : COLOR_RADAR[p.alerta.nivel_riesgo] ?? CERRADO
          const alDia = String(p.alerta.carril_cliente).toLowerCase().startsWith('al d')
          const tamano = p.alerta.nivel_riesgo === 'Crítico' ? 7 : 6
          const rotular = p.puesto < 3 && !cerrado
          return (
            <motion.g
              key={p.clave}
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: cerrado ? 0.55 : 1, scale: 1 }}
              transition={{ delay: reducido ? 0 : p.retraso, duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
              style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
              className="group cursor-pointer outline-none"
              onClick={() => onSeleccionar(p.clave)}
              onMouseEnter={() => setEncima(p)}
              onMouseLeave={() => setEncima(null)}
              onFocus={() => setEncima(p)}
              onBlur={() => setEncima(null)}
              tabIndex={0}
              role="button"
              aria-label={`${p.alerta.codigo_unidad}, riesgo ${Math.round(p.alerta.probabilidad_atraso * 100)} %, ${estadoCaso}. Abrir perfil`}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onSeleccionar(p.clave)}
            >
              <circle cx={p.x} cy={p.y} r={17} fill="transparent" />
              {activo && !reducido && (
                <circle cx={p.x} cy={p.y} r={tamano} fill="none" stroke={color} strokeWidth="2">
                  <animate attributeName="r" values={`${tamano};${tamano + 14}`} dur="1.6s" repeatCount="indefinite" />
                  <animate attributeName="stroke-opacity" values="0.9;0" dur="1.6s" repeatCount="indefinite" />
                </circle>
              )}
              {activo && <circle cx={p.x} cy={p.y} r={tamano + 5} fill="none" stroke="#F6B51E" strokeWidth="2" />}
              <circle
                cx={p.x} cy={p.y} r={tamano}
                fill={alDia ? '#0E1650' : color}
                stroke={alDia ? color : '#FFFFFF'}
                strokeWidth={alDia ? 2.5 : 1.5}
                className="transition-transform duration-150 group-hover:scale-125 group-focus-visible:scale-125"
                style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
              />
              {(estadoCaso === 'contactado' || estadoCaso === 'acuerdo') && (
                <circle cx={p.x} cy={p.y} r={tamano + 4} fill="none" stroke={estadoCaso === 'acuerdo' ? '#3DDC97' : '#85C8FF'} strokeWidth="1.8" strokeDasharray={estadoCaso === 'contactado' ? '3 2' : '0'} />
              )}
              {cerrado && <path d={`M ${p.x - 3} ${p.y} l 2 2.5 l 4 -5`} stroke="#FFFFFF" strokeWidth="1.6" fill="none" strokeLinecap="round" />}
              {rotular && (
                <text x={p.x + tamano + 5} y={p.y + 3.5} className="fill-white text-[10px] font-bold" style={{ paintOrder: 'stroke', stroke: '#080F3A', strokeWidth: 3 }}>
                  {p.alerta.codigo_unidad}
                </text>
              )}
            </motion.g>
          )
        })}

        {encima && (
          <g pointerEvents="none">
            <rect x={Math.min(encima.x + 12, 300)} y={encima.y - 40} width="104" height="34" rx="9" fill="#FFFFFF" />
            <text x={Math.min(encima.x + 12, 300) + 9} y={encima.y - 26} className="fill-[#070F3F] text-[11px] font-bold">
              {encima.alerta.codigo_unidad}  {Math.round(encima.alerta.probabilidad_atraso * 100)} %
            </text>
            <text x={Math.min(encima.x + 12, 300) + 9} y={encima.y - 13} className="fill-[#4E5672] text-[9px]">
              {encima.alerta.nivel_riesgo}, puesto {encima.puesto + 1}
            </text>
          </g>
        )}
      </svg>
    </div>
  )
}
