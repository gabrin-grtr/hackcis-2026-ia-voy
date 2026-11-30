import { useMemo, useState } from 'react'
import { EVIDENCIA, HITOS, PERFILES_FINANCIAMIENTO, SUPUESTOS, economia, estadoConductor, soles } from '../programa.js'

function Control({ etiqueta, valor, texto, min, max, paso, onCambio }) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between text-sm">
        <span className="text-niebla">{etiqueta}</span>
        <b className="tabular-nums">{texto}</b>
      </span>
      <input type="range" min={min} max={max} step={paso} value={valor} onChange={(e) => onCambio(Number(e.target.value))}
        className="mt-2 w-full accent-[#0B1FA0]" />
    </label>
  )
}

export default function Puntualidad({ alertas }) {
  const [s, setS] = useState(SUPUESTOS)
  const cambiar = (clave) => (v) => setS((a) => ({ ...a, [clave]: v }))
  const e = useMemo(() => economia(s), [s])

  const enCamino = useMemo(() => {
    const est = alertas.map((a) => estadoConductor(a, s))
    return {
      enJuego: est.filter((x) => x.ciclo.enJuego).length,
      bajarian: est.filter((x) => x.ciclo.enJuego && x.ciclo.siNoPaga.tipo === 'baja').length,
      subirian: est.filter((x) => x.ciclo.enJuego && x.ciclo.siPaga.tipo === 'sube' && x.ciclo.siNoPaga.tipo !== 'sube').length,
    }
  }, [alertas, s])

  return (
    <section aria-labelledby="titulo-puntualidad" className="space-y-8">
      <div className="max-w-3xl">
        <h1 id="titulo-puntualidad" className="font-display text-4xl font-semibold leading-[1.05] tracking-[-0.04em] sm:text-5xl">Lizzo+ con Compa</h1>
        <p className="mt-2 text-niebla">
          Millennium ya premia la puntualidad con Lizzo+ (niveles Go, Top y Vip). Compa no inventa otro programa:
          hace que Lizzo+ evite atrasos en vez de solo premiarlos después.
        </p>
      </div>

      <div id="lizzo-niveles" className="scroll-mt-24 overflow-hidden rounded-xl bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-gris-claro text-xs text-niebla">
            <tr><th className="px-5 py-3 font-semibold">Lizzo+ hoy</th><th className="px-5 py-3 font-semibold text-marca">Con Compa</th></tr>
          </thead>
          <tbody className="divide-y divide-linea">
            {[
              ['El nivel se calcula al cerrar el ciclo, cuando ya se perdió.', 'Avisa antes qué cuota decide el nivel: "a tiempo te mantienes en Top; con atraso bajas a Go".'],
              ['Beneficios de servicios: salud, asistencia vial, lavado, GNV.', 'Suma premios financieros: la tasa baja al subir a Top y a Vip, y mantenimiento gratis en Vip.'],
              ['El nivel se congela solo por accidente.', 'Agrega comodines ganados con puntualidad para otros imprevistos.'],
              ['El conductor activa beneficios por WhatsApp.', 'Ve todos los días su nivel, el mes en juego y lo que gana o pierde.'],
              ['Premia lo que ya pasó.', 'Agrega metas de ahorro y el Puntaje Compa para el próximo financiamiento.'],
            ].map(([hoy, compa]) => (
              <tr key={hoy}><td className="px-5 py-3 align-top text-niebla">{hoy}</td><td className="px-5 py-3 align-top">{compa}</td></tr>
            ))}
          </tbody>
        </table>
        <p className="border-t border-linea px-5 py-2.5 text-xs text-niebla">
          Niveles y beneficios de Lizzo+ según <a href="https://lizzo.io/beneficios-lizzo/" target="_blank" rel="noreferrer" className="font-semibold text-marca hover:underline">lizzo.io/beneficios-lizzo</a>.
        </p>
      </div>

      <ul id="lizzo-ideas" className="grid scroll-mt-24 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {EVIDENCIA.map((ev) => (
          <li key={ev.idea} className="flex flex-col rounded-xl bg-white p-5">
            <p className="font-display text-lg font-bold leading-snug">{ev.idea}</p>
            <p className="mt-1 text-sm">{ev.texto}</p>
            <p className="mt-3 border-t border-linea pt-3 text-xs leading-relaxed text-niebla">
              {ev.fuente}{' '}
              <a href={ev.url} target="_blank" rel="noreferrer" className="font-semibold text-marca underline-offset-2 hover:underline">Ver fuente</a>
            </p>
          </li>
        ))}
      </ul>

      <div id="lizzo-calculadora" className="grid scroll-mt-24 gap-6 rounded-2xl bg-white p-6 lg:grid-cols-[1fr_1.15fr] lg:p-8">
        <div>
          <h2 className="font-display text-2xl font-bold">¿Le conviene a Millennium?</h2>
          <p className="mt-1 text-sm text-niebla">
            Los datos del reto no traen precio, tasa ni plazo. Ajusta estos supuestos con las cifras reales.
          </p>
          <div className="mt-5 flex rounded-lg bg-fondo p-1" role="radiogroup" aria-label="Tipo de financiamiento">
            {PERFILES_FINANCIAMIENTO.map((pf) => {
              const activo = s.precio === pf.precio && s.tea === pf.tea && s.plazo === pf.plazo
              return (
                <button key={pf.id} role="radio" aria-checked={activo} onClick={() => setS((a) => ({ ...a, precio: pf.precio, tea: pf.tea, plazo: pf.plazo }))}
                  className={`flex-1 rounded-md py-1.5 text-sm font-semibold ${activo ? 'bg-white text-tinta shadow-sm' : 'text-niebla hover:text-tinta'}`}>
                  {pf.nombre}
                </button>
              )
            })}
          </div>
          <div className="mt-6 space-y-5">
            <Control etiqueta="Monto financiado" valor={s.precio} texto={soles(s.precio)} min={4000} max={60000} paso={500} onCambio={cambiar('precio')} />
            <Control etiqueta="Tasa efectiva anual" valor={Math.round(s.tea * 100)} texto={`${Math.round(s.tea * 100)} %`} min={15} max={80} paso={1} onCambio={(v) => cambiar('tea')(v / 100)} />
            <Control etiqueta="Plazo" valor={s.plazo} texto={`${s.plazo} cuotas semanales`} min={52} max={208} paso={4} onCambio={cambiar('plazo')} />
            <Control etiqueta="Costo de gestionar un atraso" valor={s.costoAtraso} texto={soles(s.costoAtraso)} min={20} max={400} paso={10} onCambio={cambiar('costoAtraso')} />
          </div>
          <p className="mt-6 text-xs leading-relaxed text-niebla">
            Hitos: {HITOS.map((h) => `${h.cuotas} cuotas puntuales, ${h.titulo.charAt(0).toLowerCase()}${h.titulo.slice(1)}`).join('; ')}.
            El mantenimiento gratis se valora en {soles(s.premioMantenimiento)}. Los beneficios actuales de Lizzo+ no entran en el costo porque ya existen.
          </p>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-fondo p-4">
              <p className="text-xs text-niebla">Costo por conductor que completa el programa</p>
              <p className="font-display text-3xl font-bold">{soles(e.costo)}</p>
              <p className="text-xs text-niebla">{soles(e.ahorroTasa)} en tasa y {soles(e.premios)} en mantenimiento</p>
            </div>
            <div className="rounded-xl bg-fondo p-4">
              <p className="text-xs text-niebla">Se paga solo si evita</p>
              <p className="font-display text-3xl font-bold text-turquesa">{e.atrasosParaCubrir.toFixed(1)} atrasos</p>
              <p className="text-xs text-niebla">en todo el contrato de ese conductor</p>
            </div>
          </div>

          <div className="rounded-xl bg-[#FFF4E5] p-4 text-sm leading-relaxed text-[#5C3A06]">
            <b>Ojo:</b> bajar la tasa solo le ahorra al conductor unos S/ {e.ahorroSemanalTasa.toFixed(2)} por semana, y eso casi no se nota.
            Por eso Compa se lo muestra como algo concreto: el mismo dinero equivale a <b>{e.cuotasEquivalentes.toFixed(1)} cuotas de {soles(e.cuota)}</b>.
            Un premio que se siente motiva más que un punto de tasa.
          </div>

          <div id="lizzo-juego" className="scroll-mt-24 rounded-xl bg-marca-suave p-4 text-sm leading-relaxed text-tinta">
            <b>Por qué no es un regalo:</b> el beneficio solo llega después de varias cuotas puntuales seguidas, y la rebaja se pierde si el conductor se atrasa sin avisar.
            Esta semana, en {enCamino.enJuego} de los conductores en alerta la cuota decide su nivel Lizzo+: {enCamino.bajarian} bajarían si se atrasan
            y {enCamino.subirian} solo suben si pagan a tiempo. Son los primeros a quienes recordarles lo que pueden perder.
          </div>

          <p className="text-xs text-niebla">
            Antes de aplicarlo a toda la cartera, se prueba con el piloto de 4 semanas: un grupo con el programa y otro sin él.
          </p>
        </div>
      </div>
    </section>
  )
}
