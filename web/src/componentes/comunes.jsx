export const CUADRANTES = {
  costando: { titulo: 'Le está costando', detalle: 'Quiere pagar, pero bajó su actividad' },
  crisis: { titulo: 'Crisis', detalle: 'No puede y ya venía fallando' },
  leve: { titulo: 'Riesgo leve', detalle: 'Trabaja y paga con normalidad' },
  prioriza: { titulo: 'No prioriza el pago', detalle: 'Trabaja normal, pero se atrasa' },
}

export function cuadranteDe(alerta) {
  const capacidadBaja = alerta.capacidad_pago === 'Baja'
  const voluntadBaja = alerta.voluntad_pago === 'Baja'
  if (capacidadBaja && voluntadBaja) return 'crisis'
  if (capacidadBaja) return 'costando'
  if (voluntadBaja) return 'prioriza'
  return 'leve'
}

export const COLOR_NIVEL = {
  'Crítico': 'var(--color-coral)',
  Alto: 'var(--color-ambar)',
  Preventivo: 'var(--color-turquesa)',
  Moderado: 'var(--color-niebla)',
  Bajo: 'var(--color-niebla)',
}

export function claveAlerta(a) {
  return `${a.codigo_unidad}-${a.num_cuota ?? ''}-${a.semana_iso ?? ''}`
}

export function porcentaje(valor) {
  return `${Math.round((valor ?? 0) * 100)} %`
}

export function Placa({ codigo, grande = false }) {
  return (
    <div
      className={`inline-flex flex-col overflow-hidden rounded-md border-2 border-white/90 bg-white text-center shadow-[0_6px_24px_-8px_rgba(0,0,0,.6)] ${
        grande ? 'min-w-40' : 'min-w-24'
      }`}
    >
      <span className={`bg-[#1E4FA0] font-bold tracking-[.35em] text-white ${grande ? 'text-[10px] py-px' : 'text-[8px]'}`}>
        PERÚ
      </span>
      <span
        className={`font-display font-extrabold tracking-wider text-[#0E1B3D] ${grande ? 'px-3 text-2xl' : 'px-2 text-sm'}`}
        style={{ fontStretch: '78%' }}
      >
        {codigo}
      </span>
    </div>
  )
}

export function Nivel({ nivel }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold"
      style={{ color: COLOR_NIVEL[nivel], background: `color-mix(in srgb, ${COLOR_NIVEL[nivel]} 16%, transparent)` }}
    >
      <span className="size-1.5 rounded-full" style={{ background: COLOR_NIVEL[nivel] }} />
      {nivel}
    </span>
  )
}
