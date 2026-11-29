import { motion } from 'motion/react'
import Mascota from './Mascota.jsx'

const PASOS = [
  { titulo: 'Elegir', texto: 'Tomar los contratos en alerta de 4 semanas y separarlos al azar en dos grupos parecidos.' },
  { titulo: 'Aplicar', texto: 'Un grupo recibe las medidas preventivas de Compa; el otro sigue con la gestión actual.' },
  { titulo: 'Medir', texto: 'Comparar qué porcentaje de cada grupo llega a 7 o más días de atraso y cuánto cuesta cada gestión.' },
  { titulo: 'Decidir', texto: 'Escalar solo las medidas que bajen la mora frente al grupo de comparación.' },
]

export default function Prevencion({ porMedida = {}, catalogo = {}, total }) {
  const medidas = Object.entries(porMedida).filter(([codigo]) => catalogo[codigo])
  const maximo = Math.max(1, ...medidas.map(([, n]) => n))

  return (
    <section aria-labelledby="titulo-prevencion" className="grid gap-8 lg:grid-cols-[1.1fr_1fr]">
      <div>
        <div className="flex items-center gap-4">
          <Mascota estado="feliz" tamano={64} />
          <div>
            <h2 id="titulo-prevencion" className="font-display text-3xl font-semibold leading-tight">Prevenir antes que cobrar</h2>
            <p className="mt-1 text-niebla">Qué hacer con los {total} contratos en alerta para que no lleguen a la mora.</p>
          </div>
        </div>

        <ul className="mt-6 space-y-2">
          {medidas.map(([codigo, n]) => (
            <li key={codigo} className="rounded-2xl px-4 py-3 ring-1 ring-white/10 transition-colors hover:bg-white/5">
              <div className="flex items-baseline justify-between gap-4">
                <span className="font-semibold">{catalogo[codigo].nombre}</span>
                <span className="font-display text-lg font-semibold tabular-nums text-turquesa">{n}</span>
              </div>
              <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-white/8">
                <motion.span
                  className="block h-full rounded-full bg-gradient-to-r from-turquesa to-azul"
                  initial={{ width: 0 }}
                  whileInView={{ width: `${(n / maximo) * 100}%` }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                />
              </span>
              <span className="mt-2 block text-xs text-niebla">{catalogo[codigo].hallazgo}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="vidrio self-start rounded-3xl p-6 lg:p-7">
        <h3 className="font-display text-xl font-semibold">Cómo probarlo: un piloto de 4 semanas</h3>
        <p className="mt-1 text-sm text-niebla">
          Las medidas salen del análisis de los datos, pero su efecto se demuestra con un piloto antes de aplicarlas a toda la cartera.
        </p>
        <ol className="mt-5 space-y-4">
          {PASOS.map((paso, i) => (
            <li key={paso.titulo} className="grid grid-cols-[2rem_1fr] gap-3">
              <span className="grid size-8 place-items-center rounded-full bg-taxi font-display font-bold text-noche">{i + 1}</span>
              <div>
                <p className="font-semibold">{paso.titulo}</p>
                <p className="text-sm text-niebla">{paso.texto}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-5 rounded-2xl bg-black/20 p-4 text-sm leading-relaxed ring-1 ring-white/8">
          <b>La meta:</b> que menos conductores lleguen a 7 días de atraso y que cobranzas dedique su tiempo a quien de verdad lo necesita.
        </p>
      </div>
    </section>
  )
}
