import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { simular } from '../api.js'
import { InteractiveHoverButton } from '@/components/ui/interactive-hover-button'

function Control({ id, etiqueta, valor, min, max, paso, sufijo, onCambio, deshabilitado }) {
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className="text-sm text-niebla">{etiqueta}</label>
        <span className="font-display text-xl font-semibold tabular-nums">{valor}{sufijo}</span>
      </div>
      <input
        id={id} type="range" min={min} max={max} step={paso} value={valor}
        disabled={deshabilitado}
        onChange={(e) => onCambio(Number(e.target.value))}
        className="mt-2 w-full accent-[#0B1FA0] disabled:opacity-40"
      />
    </div>
  )
}

export default function Simulador({ enLinea, cupoVigente, onAplicado }) {
  const [cupo, setCupo] = useState(Math.round(cupoVigente * 100))
  const [critico, setCritico] = useState(10)
  const [bateria, setBateria] = useState(2)
  const [resultado, setResultado] = useState(null)

  useEffect(() => {
    let vigente = true
    simular({ cupo: cupo / 100, critico: critico / 100, bateriaDias: bateria }, enLinea).then((r) => vigente && setResultado(r))
    return () => { vigente = false }
  }, [cupo, critico, bateria, enLinea])

  const gestiones = resultado
    ? [...new Set([...Object.keys(resultado.actual.por_gestion || {}), ...Object.keys(resultado.simulado.por_gestion || {})])].sort()
    : []
  const maximo = resultado
    ? Math.max(1, ...gestiones.flatMap((g) => [resultado.actual.por_gestion?.[g] ?? 0, resultado.simulado.por_gestion?.[g] ?? 0]))
    : 1

  async function aplicar() {
    await simular({ cupo: cupo / 100, critico: critico / 100, bateriaDias: bateria, aplicar: true }, enLinea)
    onAplicado()
  }

  return (
    <section aria-labelledby="titulo-sim" className="panel rounded-xl p-6 lg:p-8">
      <div className="grid gap-8 lg:grid-cols-[22rem_1fr]">
        <div>
          <h2 id="titulo-sim" className="font-display text-2xl font-semibold">Si cambia la regla</h2>
          <p className="mt-1 text-sm text-niebla">
            Ajusta el cupo o un umbral y mira cómo cambia la cola antes de aplicarlo.
          </p>
          <div className="mt-6 space-y-5">
            <Control id="cupo" etiqueta="Cupo prioritario" valor={cupo} min={5} max={50} paso={5} sufijo=" %" onCambio={setCupo} />
            <Control id="critico" etiqueta="Tramo crítico" valor={critico} min={5} max={30} paso={5} sufijo=" %" onCambio={setCritico} deshabilitado={!enLinea} />
            <Control id="bateria" etiqueta="Días con batería baja para alertar" valor={bateria} min={1} max={10} paso={1} sufijo="" onCambio={setBateria} deshabilitado={!enLinea} />
          </div>
          {!enLinea && <p className="mt-4 text-xs text-niebla">Con la API encendida se pueden simular también el tramo crítico y la batería.</p>}
          {enLinea && (
            <InteractiveHoverButton onClick={aplicar} className="mt-6 w-auto px-7 py-2.5 font-bold">
              Aplicar a la cola
            </InteractiveHoverButton>
          )}
        </div>

        <div>
          {resultado && (
            <>
              <p className="font-display text-3xl font-semibold leading-tight">
                {resultado.actual.alertas_en_cupo} contratos hoy, {resultado.simulado.alertas_en_cupo} con el cambio
              </p>
              <ul className="mt-6 space-y-3">
                {gestiones.map((g) => {
                  const antes = resultado.actual.por_gestion?.[g] ?? 0
                  const despues = resultado.simulado.por_gestion?.[g] ?? 0
                  return (
                    <li key={g} className="grid grid-cols-[11rem_1fr_3.5rem] items-center gap-3 text-sm">
                      <span className="truncate text-niebla">{g}</span>
                      <span className="relative h-5">
                        <span className="absolute inset-y-0 left-0 rounded-full bg-gris-claro" style={{ width: `${(antes / maximo) * 100}%` }} />
                        <motion.span
                          className="absolute inset-y-1 left-0 rounded-full bg-marca"
                          animate={{ width: `${(despues / maximo) * 100}%` }}
                          transition={{ type: 'spring', stiffness: 200, damping: 26 }}
                        />
                      </span>
                      <span className="text-right font-display font-semibold tabular-nums">
                        {despues}
                        {despues !== antes && (
                          <span className={`ml-1 text-xs ${despues > antes ? 'text-ambar' : 'text-turquesa'}`}>
                            {despues > antes ? '+' : ''}{despues - antes}
                          </span>
                        )}
                      </span>
                    </li>
                  )
                })}
              </ul>
              <p className="mt-4 text-xs text-niebla">Barra clara: hoy. Barra de color: con el cambio.</p>
            </>
          )}
        </div>
      </div>
    </section>
  )
}
