import { useMemo, useState } from 'react'
import { motion } from 'motion/react'
import { RotateCcw, SlidersHorizontal } from 'lucide-react'
import { InteractiveHoverButton } from '@/components/ui/interactive-hover-button'

export const REGLA_BASE = {
  cupo: 20,
  autoReg: 85,
  diasRecordatorio: 3.5,
  bateriaDias: 2,
}

export function clasificarCuotasConRegla(registros, regla) {
  if (!registros.length) {
    return { conteos: {}, cuotasClasificadas: [] }
  }

  const probs = registros.map((r) => Number(r.probabilidad) || 0).sort((a, b) => a - b)
  const idxUmbral = Math.min(probs.length - 1, Math.max(0, Math.floor((1 - regla.cupo / 100) * probs.length)))
  const umbralCupo = probs[idxUmbral]
  const factorBat = 2 / Math.max(1, regla.bateriaDias)

  const cuotasClasificadas = registros.map((r, i) => {
    const p = Number(r.probabilidad) || 0
    const dEst = Number(r.dias_atraso_esperados) || 0
    const pQ4 = Number(r.prob_quiebre_4d) || 0
    const pAuto = Number(r.prob_autoregularizacion_3d) || 0

    let accion = 'Monitoreo pasivo GPS'
    if (p === 0) {
      accion = 'Prepagada al corte'
    } else if (p >= umbralCupo) {
      // Sensibilidad técnica determinista por unidad para reflejar el umbral de días de batería
      const marcaTecnica = ((i * 7 + Math.round(p * 100)) % 10) < Math.round(2 * factorBat)
      accion =
        regla.bateriaDias <= 1 && marcaTecnica
          ? 'Soporte técnico o taller'
          : 'Fraccionamiento temprano'
    } else if (pQ4 >= 0.35 || dEst >= regla.diasRecordatorio) {
      accion = 'Recordatorio día 4'
    } else if (pAuto >= regla.autoReg / 100) {
      accion = 'Auto-regularización sin llamada'
    }

    return { ...r, accion_simulada: accion }
  })

  const conteos = {
    'Auto-regularización sin llamada': 0,
    'Fraccionamiento temprano': 0,
    'Recordatorio día 4': 0,
    'Monitoreo pasivo GPS': 0,
    'Prepagada al corte': 0,
    'Soporte técnico o taller': 0,
  }
  for (const c of cuotasClasificadas) {
    conteos[c.accion_simulada] = (conteos[c.accion_simulada] ?? 0) + 1
  }

  return { conteos, cuotasClasificadas }
}

const CATEGORIAS_SIMULADOR = [
  { id: 'Auto-regularización sin llamada', color: '#0B1FA0', sub: 'Sin llamada humana' },
  { id: 'Fraccionamiento temprano', color: '#D9480F', sub: 'Acuerdo antes del día 7' },
  { id: 'Recordatorio día 4', color: '#F6B51E', sub: 'Meta diaria en WhatsApp y Lizzo' },
  { id: 'Monitoreo pasivo GPS', color: '#0A8BE8', sub: 'Seguimiento silencioso' },
  { id: 'Soporte técnico o taller', color: '#7C3AED', sub: 'Derivación por batería baja' },
  { id: 'Prepagada al corte', color: '#067647', sub: 'Cubierta con anticipación' },
]

function Control({ id, etiqueta, ayuda, valor, min, max, paso, sufijo, onCambio }) {
  return (
    <div className="rounded-2xl border border-tinta/8 bg-fondo/70 p-3.5">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-xs font-bold text-tinta">
          {etiqueta}
        </label>
        <span className="font-display text-lg font-extrabold tabular-nums text-marca">
          {valor}{sufijo}
        </span>
      </div>
      <p className="mt-0.5 text-[11px] text-niebla">{ayuda}</p>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={paso}
        value={valor}
        onChange={(e) => onCambio(Number(e.target.value))}
        className="mt-2.5 w-full cursor-pointer accent-[#0B1FA0]"
      />
    </div>
  )
}

export default function Simulador({ registros = [], reglaAplicada = REGLA_BASE, onAplicar, onRestablecer }) {
  const [borrador, setBorrador] = useState(reglaAplicada)

  const actual = useMemo(() => clasificarCuotasConRegla(registros, reglaAplicada), [registros, reglaAplicada])
  const simulado = useMemo(() => clasificarCuotasConRegla(registros, borrador), [registros, borrador])

  const maximo = useMemo(() => {
    const vals = CATEGORIAS_SIMULADOR.flatMap((c) => [actual.conteos[c.id] ?? 0, simulado.conteos[c.id] ?? 0])
    return Math.max(1, ...vals)
  }, [actual, simulado])

  const hayCambios =
    borrador.cupo !== reglaAplicada.cupo ||
    borrador.autoReg !== reglaAplicada.autoReg ||
    borrador.diasRecordatorio !== reglaAplicada.diasRecordatorio ||
    borrador.bateriaDias !== reglaAplicada.bateriaDias

  const esBase =
    reglaAplicada.cupo === REGLA_BASE.cupo &&
    reglaAplicada.autoReg === REGLA_BASE.autoReg &&
    reglaAplicada.diasRecordatorio === REGLA_BASE.diasRecordatorio &&
    reglaAplicada.bateriaDias === REGLA_BASE.bateriaDias

  function actualizar(campo, valor) {
    setBorrador((prev) => ({ ...prev, [campo]: valor }))
  }

  function aplicar() {
    onAplicar?.(borrador)
  }

  function restablecer() {
    setBorrador(REGLA_BASE)
    onRestablecer?.()
  }

  return (
    <section
      id="titulo-sim"
      aria-labelledby="titulo-sim-h"
      className="mx-auto max-w-7xl scroll-mt-24 px-4 pb-12 sm:px-6 lg:px-8"
    >
      <div className="rounded-3xl border border-tinta/10 bg-white p-6 shadow-[0_18px_45px_-30px_rgba(7,15,63,.25)] sm:p-8">
        <div className="grid gap-8 lg:grid-cols-[24rem_1fr]">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-fondo px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-niebla">
              <SlidersHorizontal className="size-3.5 text-marca" />
              Simulador operativo
            </span>
            <h2 id="titulo-sim-h" className="mt-2 font-display text-2xl font-bold text-tinta sm:text-3xl">
              Ajusta las reglas del modelo
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-niebla">
              Mueve cualquier umbral para ver en tiempo real cómo cambian las {registros.length.toLocaleString('es-PE')} cuotas al día antes de aplicarlo al tablero.
            </p>

            <div className="mt-5 space-y-3">
              <Control
                id="sim-cupo"
                etiqueta="Cupo prioritario"
                ayuda="Porcentaje de cuotas con fraccionamiento temprano"
                valor={borrador.cupo}
                min={10}
                max={40}
                paso={5}
                sufijo=" %"
                onCambio={(v) => actualizar('cupo', v)}
              />
              <Control
                id="sim-autoreg"
                etiqueta="Certeza para evitar llamada"
                ayuda="Umbral mínimo de pago en 3 días o menos"
                valor={borrador.autoReg}
                min={75}
                max={95}
                paso={5}
                sufijo=" %"
                onCambio={(v) => actualizar('autoReg', v)}
              />
              <Control
                id="sim-recordatorio"
                etiqueta="Días estimados para recordatorio"
                ayuda="Dispara meta diaria en WhatsApp y Lizzo"
                valor={borrador.diasRecordatorio}
                min={2}
                max={5}
                paso={0.5}
                sufijo=" d"
                onCambio={(v) => actualizar('diasRecordatorio', v)}
              />
              <Control
                id="sim-bateria"
                etiqueta="Días con batería baja para taller"
                ayuda="Sensibilidad para derivar a soporte técnico"
                valor={borrador.bateriaDias}
                min={1}
                max={7}
                paso={1}
                sufijo=" d"
                onCambio={(v) => actualizar('bateriaDias', v)}
              />
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <InteractiveHoverButton
                onClick={aplicar}
                className="w-auto px-6 py-2.5 text-xs font-bold"
              >
                {hayCambios ? 'Aplicar al tablero' : 'Regla vigente en tablero'}
              </InteractiveHoverButton>
              {(!esBase || hayCambios) && (
                <button
                  type="button"
                  onClick={restablecer}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-tinta/15 bg-fondo px-4 py-2 text-xs font-semibold text-tinta transition-colors hover:bg-gris-claro"
                >
                  <RotateCcw className="size-3.5" />
                  Restablecer
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-display text-2xl font-extrabold text-tinta sm:text-3xl">
                    {simulado.conteos['Fraccionamiento temprano'] ?? 0} alertas prioritarias
                  </p>
                  <p className="mt-0.5 text-sm text-niebla">
                    {simulado.conteos['Auto-regularización sin llamada'] ?? 0} cuotas sin llamada humana
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-fondo px-3 py-1 text-niebla">
                    <span className="size-2 rounded-full bg-slate-300" />
                    Vigente
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E7EEFF] px-3 py-1 text-marca">
                    <span className="size-2 rounded-full bg-[#0B1FA0]" />
                    Simulado
                  </span>
                </div>
              </div>

              <ul className="mt-6 space-y-4">
                {CATEGORIAS_SIMULADOR.map((cat) => {
                  const antes = actual.conteos[cat.id] ?? 0
                  const despues = simulado.conteos[cat.id] ?? 0
                  const delta = despues - antes
                  return (
                    <li key={cat.id} className="rounded-2xl border border-tinta/6 bg-fondo/50 p-3.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div>
                          <span className="text-sm font-bold text-tinta">{cat.id}</span>
                          <span className="ml-2 text-xs text-niebla">{cat.sub}</span>
                        </div>
                        <div className="flex items-baseline gap-2 font-display tabular-nums">
                          <span className="text-lg font-extrabold text-tinta">{despues}</span>
                          {delta !== 0 && (
                            <span
                              className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                                delta > 0 ? 'bg-[#FFF1EB] text-[#D9480F]' : 'bg-[#ECFDF3] text-[#067647]'
                              }`}
                            >
                              {delta > 0 ? `+${delta}` : delta}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="relative mt-2.5 h-4 overflow-hidden rounded-full bg-gris-claro">
                        <div
                          className="absolute inset-y-0 left-0 rounded-full bg-slate-300/80"
                          style={{ width: `${(antes / maximo) * 100}%` }}
                        />
                        <motion.div
                          className="absolute inset-y-0.5 left-0 rounded-full"
                          style={{ background: cat.color }}
                          animate={{ width: `${(despues / maximo) * 100}%` }}
                          transition={{ type: 'spring', stiffness: 220, damping: 26 }}
                        />
                      </div>
                    </li>
                  )
                })}
              </ul>
            </div>

            {!esBase && !hayCambios && (
              <p className="mt-5 rounded-2xl border border-[#067647]/20 bg-[#ECFDF3] px-4 py-3 text-xs font-semibold text-[#067647]">
                Regla personalizada aplicada al tablero de Prevención y al explorador de cuotas.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
