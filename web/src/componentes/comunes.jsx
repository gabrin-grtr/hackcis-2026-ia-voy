import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Sparkles, X } from 'lucide-react'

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
      className={`inline-flex flex-col overflow-hidden rounded-md border-2 border-white/90 bg-white text-center shadow-sm ${
        grande ? 'min-w-40' : 'min-w-24'
      }`}
    >
      <span className={`bg-[#1E4FA0] font-bold tracking-[.35em] text-white ${grande ? 'text-[10px] py-px' : 'text-[8px]'}`}>
        PERÚ
      </span>
      <span
        className={`font-sans font-bold tracking-wider text-[#070F3F] ${grande ? 'px-3 text-2xl' : 'px-2 text-sm'}`}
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

export function FocoTutorial({ id, activo, texto, onCerrar, className = '', children }) {
  const [parpadeando, setParpadeando] = useState(false)

  useEffect(() => {
    if (!activo) {
      setParpadeando(false)
      return
    }
    setParpadeando(true)
    const t = setTimeout(() => setParpadeando(false), 5000)
    return () => clearTimeout(t)
  }, [activo, id])

  return (
    <div id={id} className={`relative scroll-mt-32 ${className}`}>
      <AnimatePresence>
        {activo && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.25 }}
            className="mb-3 flex items-start justify-between gap-3 rounded-2xl border border-[#F6B51E] bg-[#FEF6E7] px-4 py-3 text-xs shadow-[0_12px_30px_-14px_rgba(181,71,8,0.35)]"
          >
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-[#F6B51E] text-[#070F3F]">
                <Sparkles className="size-3.5" />
              </span>
              <div>
                <p className="font-bold uppercase tracking-wider text-[#B54708]">Guía del módulo</p>
                <p className="mt-0.5 text-sm font-medium leading-snug text-[#5C3A06]">{texto}</p>
              </div>
            </div>
            {onCerrar && (
              <button
                type="button"
                onClick={onCerrar}
                aria-label="Cerrar guía del módulo"
                className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-full text-[#B54708] transition-colors hover:bg-[#F6B51E]/25"
              >
                <X className="size-4" />
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="relative rounded-3xl">
        {activo && (
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0.7 }}
            animate={
              parpadeando
                ? { opacity: [0.25, 0.9, 0.25], boxShadow: ['0 0 0 2px rgba(246,181,30,0.35)', '0 0 0 8px rgba(246,181,30,0.22)', '0 0 0 2px rgba(246,181,30,0.35)'] }
                : { opacity: 0.85, boxShadow: '0 0 0 3px rgba(246,181,30,0.28)' }
            }
            transition={parpadeando ? { duration: 1.25, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.3 }}
            className="pointer-events-none absolute -inset-1 z-20 rounded-[1.65rem] border-2 border-[#F6B51E] bg-[#F6B51E]/[0.07]"
          />
        )}
        {children}
      </div>
    </div>
  )
}
