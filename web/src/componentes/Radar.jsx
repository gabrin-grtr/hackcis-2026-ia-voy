import { useMemo, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Smartphone, UserCheck } from 'lucide-react'
import {
  CATEGORIAS_ATENCION,
  CUADRANTES_RADAR,
  TEXTOS_RADAR,
  categoriaDeCuota,
  claveCuota,
  cuadranteDeCuota,
  formatearFechaCorta,
} from '../radar.js'

const C = 200
const R = 186
const VUELTA = 7

// Ángulos en grados (0 = derecha, sentido horario porque el eje y crece hacia abajo).
const SECTORES = {
  crisis: [-90, 0],
  prioriza: [0, 90],
  leve: [90, 180],
  costando: [180, 270],
}

const TINTE = {
  crisis: '#FF6B5E',
  costando: '#FFB547',
  prioriza: '#85C8FF',
  leve: '#3DDC97',
}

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

const radioDe = (fraccionPuesto) => 28 + Math.sqrt(fraccionPuesto) * (R - 42)

export default function Radar({
  cuotas = [],
  seleccion,
  onSeleccionar,
  categoriaActiva = 'todas',
  onFiltrarCategoria,
  onAbrirCaso,
  onVerCelular,
}) {
  const [encima, setEncima] = useState(null)
  const reducido = useReducedMotion()

  const { puntos, anillos, conteo } = useMemo(() => {
    const c = { costando: 0, crisis: 0, leve: 0, prioriza: 0 }
    if (!cuotas.length) return { puntos: [], anillos: [], conteo: c }

    const orden = [...cuotas].sort((a, b) => Number(b.probabilidad) - Number(a.probabilidad))
    const puesto = new Map(orden.map((q, i) => [claveCuota(q), i]))
    const total = Math.max(1, cuotas.length - 1)

    const lista = cuotas.map((q) => {
      const clave = claveCuota(q)
      const cuad = cuadranteDeCuota(q)
      c[cuad] += 1
      const cat = categoriaDeCuota(q)
      const [desde, hasta] = SECTORES[cuad]
      const grados = desde + 8 + hash(clave) * (hasta - desde - 16)
      const i = puesto.get(clave) ?? 0
      const r = radioDe(i / total)
      const rad = (grados * Math.PI) / 180
      return {
        cuota: q,
        clave,
        cuadrante: cuad,
        categoria: cat,
        puesto: i,
        x: C + r * Math.cos(rad),
        y: C + r * Math.sin(rad),
      }
    })

    const marcas = [0.12, 0.4, 0.75].map((f) => {
      const i = Math.round(f * total)
      return { r: radioDe(i / total), prob: Math.round(Number(orden[i].probabilidad) * 100) }
    })

    return { puntos: lista.sort((a, b) => b.puesto - a.puesto), anillos: marcas, conteo: c }
  }, [cuotas])

  const cuotaSeleccionada = useMemo(
    () => cuotas.find((q) => claveCuota(q) === seleccion) ?? null,
    [cuotas, seleccion],
  )
  const catSeleccionada = cuotaSeleccionada ? categoriaDeCuota(cuotaSeleccionada) : null

  const alternarCuadrante = (catId) => {
    if (!onFiltrarCategoria) return
    onFiltrarCategoria(categoriaActiva === catId ? 'todas' : catId)
  }

  const etiquetaCuadrante = (claveCuad, posicion) => {
    const info = CUADRANTES_RADAR[claveCuad]
    const activo = categoriaActiva === info.id
    const atenuado = categoriaActiva !== 'todas' && !activo
    const esDerecha = posicion.includes('right-0')
    return (
      <button
        type="button"
        onClick={() => alternarCuadrante(info.id)}
        aria-pressed={activo}
        className={`group absolute ${posicion} z-10 max-w-[9.5rem] cursor-pointer px-1 py-0.5 leading-tight transition-opacity duration-200 outline-none sm:max-w-[12.5rem] ${
          atenuado ? 'opacity-40 hover:opacity-80' : 'opacity-100'
        }`}
      >
        <span
          className={`inline-flex items-center gap-1.5 font-display text-2xl font-semibold tabular-nums transition-transform duration-150 group-hover:scale-105 sm:text-3xl ${
            esDerecha ? 'flex-row-reverse' : ''
          }`}
          style={{ color: activo ? info.color : '#FFFFFF' }}
        >
          {conteo[claveCuad]}
          <span
            className={`size-2 rounded-full transition-transform duration-150 ${
              activo ? 'scale-110' : 'scale-75 opacity-75 group-hover:scale-100 group-hover:opacity-100'
            }`}
            style={{ background: info.color }}
          />
        </span>
        <span className="block text-[11px] font-semibold text-white/95 transition-colors group-hover:text-white sm:text-xs">
          {info.etiqueta}
        </span>
        <span
          className={`mt-0.5 hidden text-[11px] leading-snug text-white/65 transition-colors group-hover:text-white/85 sm:block ${
            esDerecha ? 'ml-auto' : ''
          } ${claveCuad === 'crisis' ? 'max-w-[7.5rem]' : 'max-w-[8.75rem]'}`}
        >
          {info.detalle}
        </span>
      </button>
    )
  }

  const ticks = Array.from({ length: 72 }, (_, i) => i * 5)

  return (
    <div className="space-y-4">
      <div className="relative mx-auto aspect-square w-full max-w-[33rem]">
        {etiquetaCuadrante('costando', 'left-0 top-0 text-left')}
        {etiquetaCuadrante('crisis', 'right-0 top-0 text-right')}
        {etiquetaCuadrante('leve', 'bottom-0 left-0 text-left')}
        {etiquetaCuadrante('prioriza', 'bottom-0 right-0 text-right')}

        <svg
          viewBox="0 0 400 400"
          className="absolute inset-[16%] h-[68%] w-[68%] overflow-visible sm:inset-[10%] sm:h-[80%] sm:w-[80%]"
          role="group"
          aria-label={TEXTOS_RADAR.ariaLabel}
        >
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
            <clipPath id="recorte">
              <circle cx={C} cy={C} r={R} />
            </clipPath>
          </defs>

          <circle cx={C} cy={C} r={R + 8} fill="none" stroke="#FFFFFF" strokeOpacity=".12" strokeWidth="1" />
          <circle cx={C} cy={C} r={R} fill="url(#disco)" />
          {Object.entries(SECTORES).map(([clave, [desde, hasta]]) => {
            const catCuad = CUADRANTES_RADAR[clave]
            const resaltado = categoriaActiva === catCuad.id
            const atenuado = categoriaActiva !== 'todas' && !resaltado
            return (
              <path
                key={clave}
                d={sector(desde, hasta, R)}
                fill={TINTE[clave]}
                opacity={resaltado ? 0.2 : atenuado ? 0.02 : clave === 'crisis' ? 0.12 : 0.05}
                className="cursor-pointer transition-opacity duration-200"
                onClick={() => alternarCuadrante(catCuad.id)}
              />
            )
          })}

          {ticks.map((g) => {
            const a = (g * Math.PI) / 180
            const largo = g % 30 === 0 ? 9 : 4
            return (
              <line
                key={g}
                x1={C + R * Math.cos(a)}
                y1={C + R * Math.sin(a)}
                x2={C + (R - largo) * Math.cos(a)}
                y2={C + (R - largo) * Math.sin(a)}
                stroke="#FFFFFF"
                strokeOpacity={g % 30 === 0 ? 0.45 : 0.18}
              />
            )
          })}

          {anillos.map((a) => (
            <g key={a.r}>
              <circle cx={C} cy={C} r={a.r} fill="none" stroke="#FFFFFF" strokeOpacity=".2" strokeDasharray="2 4" />
              <rect x={C - a.r - 15} y={C - 7.5} width="30" height="15" rx="7.5" fill="#080F3A" stroke="#FFFFFF" strokeOpacity=".14" />
              <text x={C - a.r} y={C + 3.5} textAnchor="middle" className="fill-white/80 text-[9.5px] font-semibold">
                {a.prob} %
              </text>
            </g>
          ))}
          <line x1={C} y1={C - R} x2={C} y2={C + R} stroke="#FFFFFF" strokeOpacity=".14" />
          <line x1={C - R} y1={C} x2={C + R} y2={C} stroke="#FFFFFF" strokeOpacity=".14" />

          {!reducido && (
            <g clipPath="url(#recorte)" pointerEvents="none">
              <g>
                <animateTransform
                  attributeName="transform"
                  type="rotate"
                  from={`-90 ${C} ${C}`}
                  to={`270 ${C} ${C}`}
                  dur={`${VUELTA}s`}
                  repeatCount="indefinite"
                />
                <path
                  d={`M ${C} ${C} L ${C + R} ${C} A ${R} ${R} 0 0 0 ${C + R * Math.cos(-0.7)} ${C + R * Math.sin(-0.7)} Z`}
                  fill="url(#haz)"
                />
                <line x1={C} y1={C} x2={C + R} y2={C} stroke="#F6B51E" strokeWidth="1.6" strokeOpacity=".85" />
              </g>
            </g>
          )}

          <circle cx={C} cy={C} r="4" fill="#FF6B5E" />
          <circle cx={C} cy={C} r="9" fill="none" stroke="#FF6B5E" strokeOpacity=".5" />

          {puntos.map((p) => {
            const activo = seleccion === p.clave
            const enFiltro = categoriaActiva === 'todas' || p.categoria.id === categoriaActiva
            const tamano = activo ? 6.5 : p.categoria.id === 'fraccionamiento' ? 4.4 : 3.4
            const rotular = activo && enFiltro
            const etiquetaIzquierda = p.x > 310
            return (
              <g
                key={p.clave}
                style={{ opacity: enFiltro ? (activo ? 1 : 0.88) : 0.14 }}
                className="group cursor-pointer outline-none transition-opacity duration-200"
                onClick={() => onSeleccionar?.(p.clave)}
                onMouseEnter={() => setEncima(p)}
                onMouseLeave={() => setEncima(null)}
                onFocus={() => setEncima(p)}
                onBlur={() => setEncima(null)}
                tabIndex={0}
                role="button"
                aria-label={`${p.cuota.codigo_cliente}, cuota ${p.cuota.n_cuota}, riesgo ${Math.round(Number(p.cuota.probabilidad) * 100)} %`}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onSeleccionar?.(p.clave)}
              >
                <circle cx={p.x} cy={p.y} r={10} fill="transparent" />
                {activo && !reducido && (
                  <circle cx={p.x} cy={p.y} r={tamano} fill="none" stroke={p.categoria.color} strokeWidth="2">
                    <animate attributeName="r" values={`${tamano};${tamano + 14}`} dur="1.6s" repeatCount="indefinite" />
                    <animate attributeName="stroke-opacity" values="0.95;0" dur="1.6s" repeatCount="indefinite" />
                  </circle>
                )}
                {activo && <circle cx={p.x} cy={p.y} r={tamano + 4.5} fill="none" stroke="#F6B51E" strokeWidth="2" />}
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={tamano}
                  fill={p.categoria.color}
                  stroke={activo ? '#FFFFFF' : '#080F3A'}
                  strokeWidth={activo ? 1.8 : 0.8}
                />
                {rotular && (
                  <text
                    x={etiquetaIzquierda ? p.x - tamano - 6 : p.x + tamano + 6}
                    y={p.y + 3.5}
                    textAnchor={etiquetaIzquierda ? 'end' : 'start'}
                    className="fill-white text-[10.5px] font-bold"
                    style={{ paintOrder: 'stroke', stroke: '#080F3A', strokeWidth: 3.5 }}
                  >
                    {p.cuota.codigo_cliente}
                  </text>
                )}
              </g>
            )
          })}

          {encima && (() => {
            const titulo = `${encima.cuota.codigo_cliente} · C${encima.cuota.n_cuota}`
            const detalle = `Riesgo ${Math.round(Number(encima.cuota.probabilidad) * 100)} % · ${encima.categoria.etiquetaCorta}`
            const ancho = Math.max(150, Math.ceil(Math.max(titulo.length * 6.5, detalle.length * 5.4)) + 20)
            const x = Math.min(encima.x + 12, 400 - ancho - 4)
            const y = Math.max(encima.y - 44, 6)
            return (
              <g pointerEvents="none">
                <rect x={x} y={y} width={ancho} height="38" rx="9" fill="#FFFFFF" stroke="#070F3F" strokeOpacity="0.12" />
                <text x={x + 10} y={y + 15} className="fill-[#070F3F] text-[10.5px] font-bold">
                  {titulo}
                </text>
                <text x={x + 10} y={y + 29} className="fill-[#4E5672] text-[9px]">
                  {detalle}
                </text>
              </g>
            )
          })()}
        </svg>
      </div>

      {/* Leyenda interactiva por cuadrante */}
      <div className="border-t border-white/15 pt-4">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-white/70">{TEXTOS_RADAR.ayudaLeyenda}</p>
          {categoriaActiva !== 'todas' && (
            <button
              type="button"
              onClick={() => onFiltrarCategoria?.('todas')}
              className="cursor-pointer rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-white transition-colors hover:bg-white/20"
            >
              {TEXTOS_RADAR.limpiarFiltro}
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2">
          {CATEGORIAS_ATENCION.map((cat, idx) => {
            const activo = categoriaActiva === cat.id
            return (
              <motion.button
                key={cat.id}
                type="button"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.06 * idx, duration: 0.25 }}
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => alternarCuadrante(cat.id)}
                aria-pressed={activo}
                className={`flex cursor-pointer items-center justify-between gap-2 rounded-2xl border px-3 py-2 text-left text-xs transition-colors ${
                  activo
                    ? 'border-white/45 bg-white/18 text-white shadow-sm'
                    : 'border-white/10 bg-white/[0.06] text-white/80 hover:border-white/25 hover:bg-white/12'
                }`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span className="size-2.5 shrink-0 rounded-full ring-1 ring-white/70" style={{ background: cat.color }} />
                  <span className="truncate font-semibold">{cat.etiqueta}</span>
                </span>
                <span className="font-display text-sm font-semibold tabular-nums text-white">
                  {conteo[cat.cuadrante]}
                </span>
              </motion.button>
            )
          })}
        </div>
      </div>

      {/* Tarjeta limpia para la cuota seleccionada */}
      <AnimatePresence mode="wait">
        {cuotaSeleccionada && catSeleccionada ? (
          <motion.div
            key={claveCuota(cuotaSeleccionada)}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="rounded-2xl bg-white p-4 text-tinta shadow-md"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-niebla">
                  {TEXTOS_RADAR.etiquetaSeleccion}
                </p>
                <p className="font-display text-lg font-semibold text-tinta">
                  {cuotaSeleccionada.codigo_cliente} · Cuota {cuotaSeleccionada.n_cuota}
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${catSeleccionada.fondoSuave} ${catSeleccionada.textoClase} ${catSeleccionada.bordeClase}`}
              >
                <span className="size-1.5 rounded-full" style={{ background: catSeleccionada.colorTexto }} />
                {catSeleccionada.etiqueta}
              </span>
            </div>

            <dl className="mt-3 grid grid-cols-3 items-stretch gap-2 rounded-xl bg-fondo p-2.5 text-xs">
              <div className="flex flex-col justify-between">
                <dt className="text-[11px] leading-snug text-niebla">{TEXTOS_RADAR.vencimiento}</dt>
                <dd className="mt-1 font-display text-sm font-semibold text-tinta tabular-nums">
                  {formatearFechaCorta(cuotaSeleccionada.fecha_esperada)}
                </dd>
              </div>
              <div className="flex flex-col justify-between">
                <dt className="text-[11px] leading-snug text-niebla">{TEXTOS_RADAR.diasEstimados}</dt>
                <dd className="mt-1 font-display text-sm font-semibold text-tinta tabular-nums">
                  {Number(cuotaSeleccionada.dias_atraso_esperados).toFixed(1)} días
                </dd>
              </div>
              <div className="flex flex-col justify-between">
                <dt className="text-[11px] leading-snug text-niebla">{TEXTOS_RADAR.certezaAuto}</dt>
                <dd className="mt-1 font-display text-sm font-semibold text-[#067647] tabular-nums">
                  {Math.round(Number(cuotaSeleccionada.prob_autoregularizacion_3d) * 100)} %
                </dd>
              </div>
            </dl>

            <div className="mt-3">
              <p className="text-[11px] font-semibold text-niebla">{TEXTOS_RADAR.accionSugerida}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-tinta">{catSeleccionada.accionSugerida}</p>
            </div>

            <div className="mt-3 flex flex-wrap gap-2 border-t border-tinta/10 pt-3">
              <button
                type="button"
                onClick={() => onAbrirCaso?.(cuotaSeleccionada.codigo_cliente)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-tinta px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-marca"
              >
                <UserCheck className="size-3.5" />
                {TEXTOS_RADAR.botonCasos}
              </button>
              <button
                type="button"
                onClick={() => onVerCelular?.(cuotaSeleccionada.codigo_cliente)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-tinta/15 bg-fondo px-3.5 py-1.5 text-xs font-semibold text-tinta transition-colors hover:bg-tinta hover:text-white"
              >
                <Smartphone className="size-3.5" />
                {TEXTOS_RADAR.botonCelular}
              </button>
            </div>
          </motion.div>
        ) : (
          <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-xs text-white/80">
            {TEXTOS_RADAR.sinSeleccion}
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
