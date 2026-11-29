import { useMemo, useState } from 'react'
import { EVIDENCIA, HITOS, SUPUESTOS, economia, estadoConductor, soles } from '../programa.js'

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
      cerca: est.filter((x) => x.siguiente && x.faltan <= 2).length,
      conRacha: est.filter((x) => x.racha >= 6).length,
    }
  }, [alertas, s])

  return (
    <section aria-labelledby="titulo-puntualidad" className="space-y-8">
      <div className="max-w-3xl">
        <h2 id="titulo-puntualidad" className="font-display text-3xl font-bold leading-tight">Programa Dueño puntual</h2>
        <p className="mt-2 text-niebla">
          El modelo avisa quién está en riesgo; este programa le da al conductor razones para pagar a tiempo.
          Cada idea ya funcionó en financiamiento de motos o en créditos parecidos.
        </p>
      </div>

      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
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

      <div className="grid gap-6 rounded-2xl bg-white p-6 lg:grid-cols-[1fr_1.15fr] lg:p-8">
        <div>
          <h3 className="font-display text-2xl font-bold">¿Le conviene a Millennium?</h3>
          <p className="mt-1 text-sm text-niebla">
            Los datos del reto no traen precio, tasa ni plazo. Ajusta estos supuestos con las cifras reales.
          </p>
          <div className="mt-6 space-y-5">
            <Control etiqueta="Monto financiado" valor={s.precio} texto={soles(s.precio)} min={4000} max={60000} paso={500} onCambio={cambiar('precio')} />
            <Control etiqueta="Tasa efectiva anual" valor={Math.round(s.tea * 100)} texto={`${Math.round(s.tea * 100)} %`} min={15} max={80} paso={1} onCambio={(v) => cambiar('tea')(v / 100)} />
            <Control etiqueta="Plazo" valor={s.plazo} texto={`${s.plazo} cuotas semanales`} min={52} max={208} paso={4} onCambio={cambiar('plazo')} />
            <Control etiqueta="Costo de gestionar un atraso" valor={s.costoAtraso} texto={soles(s.costoAtraso)} min={20} max={400} paso={10} onCambio={cambiar('costoAtraso')} />
          </div>
          <p className="mt-6 text-xs leading-relaxed text-niebla">
            Hitos: {HITOS.map((h) => `${h.cuotas} cuotas seguidas, ${h.titulo.toLowerCase()}`).join('; ')}.
            El mantenimiento gratis se valora en {soles(s.premioMantenimiento)}.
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

          <div className="rounded-xl bg-marca-suave p-4 text-sm leading-relaxed text-tinta">
            <b>Por qué no es un regalo:</b> el beneficio solo llega después de varias cuotas puntuales seguidas, y la rebaja se pierde si el conductor se atrasa sin avisar.
            Esta semana, {enCamino.cerca} de los conductores en alerta están a 1 o 2 cuotas de su próximo premio y {enCamino.conRacha} ya llevan 6 o más cuotas puntuales:
            son los primeros a quienes recordarles lo que pueden perder.
          </div>

          <p className="text-xs text-niebla">
            Antes de aplicarlo a toda la cartera, se prueba con el piloto de 4 semanas: un grupo con el programa y otro sin él.
          </p>
        </div>
      </div>
    </section>
  )
}
