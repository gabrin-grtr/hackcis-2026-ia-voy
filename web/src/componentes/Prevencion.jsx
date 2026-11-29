import { motion } from 'motion/react'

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
        <h2 id="titulo-prevencion" className="scroll-mt-28 font-display text-3xl font-bold leading-tight">Medidas para que no caigan en mora</h2>
        <p className="mt-1 text-niebla">Cuántos de los {total} contratos en alerta reciben cada medida y qué dato la respalda.</p>

        <ul className="mt-6 space-y-2">
          {medidas.map(([codigo, n]) => (
            <li key={codigo} className="rounded-xl bg-white px-5 py-4">
              <div className="flex items-baseline justify-between gap-4">
                <span className="font-semibold">{catalogo[codigo].nombre}</span>
                <span className="font-display text-lg font-semibold tabular-nums text-turquesa">{n}</span>
              </div>
              <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-gris-claro">
                <motion.span
                  className="block h-full origin-left rounded-full bg-turquesa"
                  style={{ width: `${(n / maximo) * 100}%` }}
                  initial={{ scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: true, margin: '-80px' }}
                  transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
                />
              </span>
              <span className="mt-2 block text-xs text-niebla">{catalogo[codigo].hallazgo}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="panel self-start rounded-xl p-6 lg:p-7">
        <h3 className="font-display text-2xl font-bold">Cómo probarlo: un piloto de 4 semanas</h3>
        <p className="mt-1 text-sm text-niebla">
          Las medidas salen del análisis de los datos, pero su efecto se demuestra con un piloto antes de aplicarlas a toda la cartera.
        </p>
        <ol className="mt-5 space-y-4">
          {PASOS.map((paso, i) => (
            <li key={paso.titulo} className="grid grid-cols-[2rem_1fr] gap-3">
              <span className="grid size-8 place-items-center rounded-full bg-marca-suave font-display font-bold text-marca">{i + 1}</span>
              <div>
                <p className="font-semibold">{paso.titulo}</p>
                <p className="text-sm text-niebla">{paso.texto}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-5 rounded-lg bg-fondo p-4 text-sm leading-relaxed ring-1 ring-linea">
          <b>La meta:</b> que menos conductores lleguen a 7 días de atraso y que cobranzas dedique su tiempo a quien de verdad lo necesita.
        </p>
      </div>
    </section>
  )
}
