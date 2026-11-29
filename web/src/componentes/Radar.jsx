import { useMemo, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { CUADRANTES, COLOR_NIVEL, claveAlerta, cuadranteDe } from './comunes.jsx'

const C = 200
const BARRIDA = 2.6

// Ángulos en grados (0 = derecha, sentido horario porque el eje y crece hacia abajo).
const SECTORES = {
  crisis: [-90, 0],
  prioriza: [0, 90],
  leve: [90, 180],
  costando: [180, 270],
}

function hash(texto) {
  let h = 2166136261
  for (const c of texto) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return (h >>> 0) / 4294967295
}

export default function Radar({ alertas, seleccion, seguimiento = {}, onSeleccionar }) {
  const [encima, setEncima] = useState(null)
  const reducido = useReducedMotion()

  const puntos = useMemo(() => {
    if (!alertas.length) return []
    // El radio depende del orden de riesgo y no de la probabilidad exacta: así los contratos
    // con probabilidades parecidas no se amontonan y el más riesgoso sigue en el centro.
    const orden = [...alertas].sort((a, b) => b.probabilidad_atraso - a.probabilidad_atraso)
    const puesto = new Map(orden.map((a, i) => [claveAlerta(a), i]))
    const total = Math.max(1, alertas.length - 1)
    return alertas.map((a) => {
      const [desde, hasta] = SECTORES[cuadranteDe(a)]
      const grados = desde + 8 + hash(claveAlerta(a)) * (hasta - desde - 16)
      const t = 1 - puesto.get(claveAlerta(a)) / total
      const r = 34 + Math.sqrt(1 - t) * 146
      const rad = (grados * Math.PI) / 180
      const desdeArriba = (((grados + 90) % 360) + 360) % 360
      return {
        alerta: a,
        clave: claveAlerta(a),
        x: C + r * Math.cos(rad),
        y: C + r * Math.sin(rad),
        retraso: (desdeArriba / 360) * BARRIDA,
      }
    })
  }, [alertas])

  const conteo = useMemo(() => {
    const c = { costando: 0, crisis: 0, leve: 0, prioriza: 0 }
    alertas.forEach((a) => (c[cuadranteDe(a)] += 1))
    return c
  }, [alertas])

  const etiqueta = (clave, posicion) => (
    <div className={`absolute ${posicion} max-w-[8.5rem] text-left leading-tight sm:max-w-[11rem]`}>
      <span className="font-display text-lg font-semibold text-tinta">
        {conteo[clave]} <span className="font-sans text-sm font-medium text-tinta/90">{CUADRANTES[clave].titulo}</span>
      </span>
      <span className="block text-xs text-niebla">{CUADRANTES[clave].detalle}</span>
    </div>
  )

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[34rem]">
      {etiqueta('costando', 'left-0 top-0')}
      {etiqueta('crisis', 'right-0 top-0 text-right')}
      {etiqueta('leve', 'bottom-0 left-0')}
      {etiqueta('prioriza', 'bottom-0 right-0 text-right')}

      <svg viewBox="0 0 400 400" className="absolute inset-[8%] h-[84%] w-[84%] overflow-visible" role="img"
        aria-label="Radar de riesgo: mientras más cerca del centro, mayor probabilidad de atraso">
        <defs>
          <radialGradient id="fondoRadar">
            <stop offset="0%" stopColor="rgba(76,125,255,.28)" />
            <stop offset="70%" stopColor="rgba(76,125,255,.06)" />
            <stop offset="100%" stopColor="rgba(76,125,255,0)" />
          </radialGradient>
          <linearGradient id="haz" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="rgba(61,214,181,0)" />
            <stop offset="100%" stopColor="rgba(61,214,181,.45)" />
          </linearGradient>
        </defs>

        <circle cx={C} cy={C} r={190} fill="url(#fondoRadar)" />
        {[60, 120, 180].map((r) => (
          <circle key={r} cx={C} cy={C} r={r} fill="none" stroke="rgba(234,240,255,.12)" strokeDasharray={r === 180 ? '0' : '3 5'} />
        ))}
        <line x1={C} y1={10} x2={C} y2={390} stroke="rgba(234,240,255,.14)" />
        <line x1={10} y1={C} x2={390} y2={C} stroke="rgba(234,240,255,.14)" />
        <text x={C + 6} y={C - 186} className="fill-niebla text-[9px]">menos riesgo</text>
        <circle cx={C} cy={C} r="3" fill="#FF6B6B" />
        <text x={C + 6} y={C + 14} className="fill-coral text-[9px]">más riesgo</text>

        {!reducido && (
          <g opacity="1">
            <animateTransform attributeName="transform" type="rotate" from={`-90 ${C} ${C}`} to={`270 ${C} ${C}`} dur={`${BARRIDA}s`} fill="freeze" />
            <animate attributeName="opacity" values="1;1;0" keyTimes="0;0.88;1" dur={`${BARRIDA}s`} fill="freeze" />
            <path d={`M ${C} ${C} L ${C + 190} ${C} A 190 190 0 0 0 ${C + 190 * Math.cos(-0.55)} ${C + 190 * Math.sin(-0.55)} Z`} fill="url(#haz)" />
            <line x1={C} y1={C} x2={C + 190} y2={C} stroke="#3DD6B5" strokeWidth="1.5" />
          </g>
        )}

        {puntos.map((p) => {
          const activo = seleccion === p.clave
          const estadoCaso = seguimiento[p.clave]?.estado ?? 'pendiente'
          const cerrado = estadoCaso === 'cerrado'
          const color = cerrado ? 'rgba(234,240,255,.35)' : COLOR_NIVEL[p.alerta.nivel_riesgo]
          const alDia = String(p.alerta.carril_cliente).toLowerCase().startsWith('al d')
          return (
            <motion.g
              key={p.clave}
              initial={{ opacity: 0, scale: 0.2 }}
              animate={{ opacity: cerrado ? 0.45 : 1, scale: 1 }}
              transition={{ delay: reducido ? 0 : p.retraso, duration: 0.35 }}
              style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
              className="cursor-pointer"
              onClick={() => onSeleccionar(p.clave)}
              onMouseEnter={() => setEncima(p)}
              onMouseLeave={() => setEncima(null)}
              tabIndex={0}
              role="button"
              aria-label={`${p.alerta.codigo_unidad}, riesgo ${Math.round(p.alerta.probabilidad_atraso * 100)} %, ${estadoCaso}. Abrir perfil`}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onSeleccionar(p.clave)}
            >
              <circle cx={p.x} cy={p.y} r={12} fill="transparent" />
              {activo && (
                <motion.circle
                  cx={p.x} cy={p.y} r={7} fill="none" stroke={color} strokeWidth="1.5"
                  initial={{ r: 7, opacity: 0.9 }}
                  animate={{ r: 16, opacity: 0 }}
                  transition={{ duration: 1.4, repeat: Infinity }}
                />
              )}
              <circle
                cx={p.x} cy={p.y} r={activo ? 7 : 5}
                fill={alDia ? 'transparent' : color}
                stroke={color} strokeWidth={alDia ? 2 : 0}
                style={{ filter: cerrado ? 'none' : `drop-shadow(0 0 6px ${color})` }}
              />
              {(estadoCaso === 'contactado' || estadoCaso === 'acuerdo') && (
                <circle cx={p.x} cy={p.y} r={9} fill="none" stroke={estadoCaso === 'acuerdo' ? '#FFD23F' : '#4C7DFF'} strokeWidth="1.5" />
              )}
              {cerrado && <path d={`M ${p.x - 3} ${p.y} l 2 2.5 l 4 -5`} stroke="#0E1B3D" strokeWidth="1.6" fill="none" strokeLinecap="round" />}
            </motion.g>
          )
        })}

        {encima && (
          <g pointerEvents="none">
            <rect x={encima.x + 10} y={encima.y - 26} width="92" height="22" rx="6" fill="rgba(14,27,61,.92)" stroke="rgba(234,240,255,.2)" />
            <text x={encima.x + 18} y={encima.y - 11} className="fill-tinta text-[11px] font-semibold">
              {encima.alerta.codigo_unidad} {Math.round(encima.alerta.probabilidad_atraso * 100)}%
            </text>
          </g>
        )}
      </svg>
    </div>
  )
}
