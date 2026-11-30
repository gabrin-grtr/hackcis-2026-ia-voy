import { useMemo } from 'react'

// Ciudad ilustrativa para la pantalla de inicio. Calles y vehículos son inventados:
// nunca se dibujan ubicaciones ni recorridos reales de conductores.

const COLORES = ['#FFB547', '#FFB547', '#FFB547', '#FFD089', '#FF6B5E', '#3DDC97']
const CX = 1030
const CY = 450

function generador(semilla) {
  let s = semilla
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}

function girar(x, y, grados, ox = 900, oy = 450) {
  const a = (grados * Math.PI) / 180
  return [ox + (x - ox) * Math.cos(a) - (y - oy) * Math.sin(a), oy + (x - ox) * Math.sin(a) + (y - oy) * Math.cos(a)]
}

function useCiudad() {
  return useMemo(() => {
    const rnd = generador(7)
    const costa = []
    for (let y = -20; y <= 920; y += 30) costa.push([520 + Math.sin(y / 140) * 60 + Math.sin(y / 47) * 14 + (y / 900) * 90, y])
    const tierra = `M ${costa.map((p) => p.join(' ')).join(' L ')} L 1460 920 L 1460 -20 Z`
    const borde = `M ${costa.map((p) => p.join(' ')).join(' L ')}`
    const verticales = []
    for (let x = 300; x < 1700; x += 34 + rnd() * 26) verticales.push([x, x + (rnd() - 0.5) * 40])
    const horizontales = []
    for (let y = -300; y < 1200; y += 30 + rnd() * 24) horizontales.push([y, y + (rnd() - 0.5) * 30])
    const avenidas = [[480, -200, 1500, 1100], [600, 1000, 1600, 100], [350, 420, 1700, 520], [1000, -300, 950, 1200]]
    const puntos = Array.from({ length: 220 }, (_, i) => {
      let x
      let y
      let ejeX = rnd() < 0.5
      if (rnd() < 0.35) {
        const [a, b, c, d] = avenidas[Math.floor(rnd() * avenidas.length)]
        const t = rnd()
        x = a + (c - a) * t
        y = b + (d - b) * t
      } else {
        x = 560 + rnd() * 900
        y = rnd() * 900
        if (ejeX) y = Math.round(y / 30) * 30
        else x = Math.round(x / 34) * 34
      }
      // destino en el radar (espiral), para la transición. Los puntos viven en un grupo girado
      // -14°, así que el destino se gira +14° para que en pantalla caiga en el centro del radar.
      const ang = (i / 220) * Math.PI * 2 * 7
      const rad = 40 + (i % 37) * 6.2
      const [tx, ty] = girar(CX + Math.cos(ang) * rad, CY + Math.sin(ang) * rad, 14)
      return {
        x, y, ejeX,
        color: COLORES[Math.floor(rnd() * COLORES.length)],
        r: 1.4 + rnd() * 1.8,
        dur: 6 + rnd() * 10,
        retraso: -rnd() * 10,
        dx: tx - x,
        dy: ty - y,
      }
    })
    return { tierra, borde, verticales, horizontales, avenidas, puntos }
  }, [])
}

// claro: solo vehículos y anillos, para dibujarlos sobre el mapa de papel de la portada.
export default function Ciudad({ fase = 'ciudad', claro = false }) {
  const c = useCiudad()
  const radar = fase === 'radar'
  return (
    <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden="true">
      <defs>
        <radialGradient id="ciudad-fondo" cx="68%" cy="48%" r="55%">
          <stop offset="0" stopColor="#16224A" />
          <stop offset=".6" stopColor="#0C1533" />
          <stop offset="1" stopColor="#070D24" />
        </radialGradient>
        <filter id="ciudad-brillo" x="-200%" y="-200%" width="500%" height="500%">
          <feGaussianBlur stdDeviation="3.2" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <filter id="ciudad-halo" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="14" /></filter>
        <clipPath id="ciudad-tierra"><path d={c.tierra} /></clipPath>
      </defs>

      {!claro && <>
      <rect width="1440" height="900" fill="#04081A" />
      <path d={c.tierra} fill="url(#ciudad-fondo)" />
      <path d={c.borde} fill="none" stroke="#85C8FF" strokeOpacity=".25" strokeWidth="1.5" />

      <g className="ciudad-calles" style={{ opacity: radar ? 0.3 : 1 }}>
        <g transform="rotate(-14 900 450)" clipPath="url(#ciudad-tierra)">
          {c.verticales.map(([a, b]) => <line key={`v${a}`} x1={a} y1={-300} x2={b} y2={1200} stroke="#2A3A6E" strokeOpacity=".5" strokeWidth=".8" />)}
          {c.horizontales.map(([a, b]) => <line key={`h${a}`} x1={300} y1={a} x2={1700} y2={b} stroke="#2A3A6E" strokeOpacity=".5" strokeWidth=".8" />)}
          {c.avenidas.map(([a, b, x2, y2]) => <line key={`a${a}${b}`} x1={a} y1={b} x2={x2} y2={y2} stroke="#4A63B8" strokeOpacity=".55" strokeWidth="2.2" />)}
        </g>
        {[[980, 380, 70], [1180, 560, 55], [820, 620, 45]].map(([x, y, r]) => (
          <circle key={x} cx={x} cy={y} r={r} fill="#FFB547" opacity=".12" filter="url(#ciudad-halo)" />
        ))}
      </g>
      </>}

      <g transform="rotate(-14 900 450)">
        {c.puntos.map((p, i) => (
          <g key={i} className="ciudad-punto" style={{ transform: radar ? `translate(${p.dx}px, ${p.dy}px)` : 'translate(0px, 0px)', transitionDelay: `${(i % 23) * 18}ms` }}>
            <g className={radar ? '' : p.ejeX ? 'ciudad-rueda-x' : 'ciudad-rueda-y'} style={{ animationDuration: `${p.dur}s`, animationDelay: `${p.retraso}s` }}>
              <line x1={p.x} y1={p.y} x2={p.ejeX ? p.x - 14 : p.x} y2={p.ejeX ? p.y : p.y - 14} stroke={p.color} strokeOpacity={radar ? 0 : 0.2} strokeWidth="1.2" strokeLinecap="round" />
              <circle cx={p.x} cy={p.y} r={claro ? p.r + 1 : p.r} fill={p.color} stroke={claro ? '#FFFFFF' : 'none'} strokeWidth="1.2" filter={claro ? undefined : 'url(#ciudad-brillo)'} />
            </g>
          </g>
        ))}
      </g>

      <g className="ciudad-anillos" style={{ opacity: radar ? 1 : 0 }}>
        {[60, 120, 180, 240].map((r) => <circle key={r} cx={CX} cy={CY} r={r} fill="none" stroke={claro ? '#070F3F' : '#BFD9FF'} strokeOpacity={claro ? 0.25 : 0.35} strokeDasharray="2 5" />)}
        <circle cx={CX} cy={CY} r="262" fill={claro ? 'rgba(255,255,255,.35)' : 'none'} stroke={claro ? '#F6B51E' : '#85C8FF'} strokeOpacity={claro ? 0.9 : 0.5} strokeWidth="1.5" />
        <circle cx={CX} cy={CY} r="5" fill="#FF6B5E" />
      </g>
    </svg>
  )
}
