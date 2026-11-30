import { useEffect, useMemo, useState } from 'react'
import { motion } from 'motion/react'
import { csvDesdeRegistros, obtenerEntregable } from '../api.js'
import { AL_DIA, ALCANCE, CAMBIO_ZONA, COMPARACIONES, DESCARTADAS, IMPACTO, POR_GESTION, ZONAS } from '../hallazgos.js'

// Paleta validada (scripts/validate_palette.js, modo claro): riesgo y referencia.
const RIESGO = '#D9480F'
const REFERENCIA = '#2F5BD3'
const NIVELES = { 'Crítico': '#B42318', Alto: '#B54708', Moderado: '#2F5BD3', Bajo: '#7D88AD' }
const SALIDA = [0.23, 1, 0.32, 1]
const pct = (v, d = 1) => `${Number(v).toFixed(d)} %`

function Titulo({ id, titulo, texto }) {
  return (
    <div id={id} className="mb-6 max-w-3xl scroll-mt-24">
      <h2 className="font-display text-3xl font-bold leading-tight">{titulo}</h2>
      {texto && <p className="mt-2 text-niebla">{texto}</p>}
    </div>
  )
}

function Barra({ valor, maximo = 100, color, etiqueta, ayuda }) {
  return (
    <div title={ayuda} className="group">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="text-niebla">{etiqueta}</span>
        <b className="tabular-nums text-tinta">{pct(valor)}</b>
      </div>
      <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-gris-claro">
        <div className="barra h-full w-full rounded-full" style={{ background: color, transform: `scaleX(${Math.min(1, valor / maximo)})` }} />
      </div>
    </div>
  )
}

function Entregable() {
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [visibles, setVisibles] = useState(25)

  useEffect(() => { obtenerEntregable().then(setDatos).catch((e) => setError(e.message)) }, [])

  const filtrados = useMemo(() => {
    if (!datos) return []
    const q = busqueda.trim().toLowerCase()
    return q ? datos.registros.filter((r) => r.codigo_cliente.toLowerCase().includes(q)) : datos.registros
  }, [datos, busqueda])

  function descargar() {
    if (datos.enLinea) {
      window.location.href = '/api/entregable/csv'
      return
    }
    const blob = new Blob([csvDesdeRegistros(datos.registros)], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `entregable_millennium_${datos.fecha_corte}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  if (error) return <p className="rounded-xl bg-white p-6 text-coral">No se pudo cargar el entregable: {error}</p>
  if (!datos) {
    return <div className="grid gap-4 rounded-2xl bg-white p-8 sm:grid-cols-4">{[0, 1, 2, 3].map((i) => <span key={i} className="esqueleto h-20 rounded-xl" />)}</div>
  }

  const e = datos.estadisticas
  const maxHist = Math.max(1, ...e.histograma.map((h) => h.cantidad))
  return (
    <div className="rounded-2xl bg-white p-6 lg:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-niebla">Corte {datos.fecha_corte}, fuente: {datos.origen}</p>
          <p className="mt-1 flex flex-wrap gap-1.5">
            {datos.columnas_csv.map((c) => <code key={c} className="rounded bg-fondo px-2 py-0.5 text-[13px] text-tinta">{c}</code>)}
          </p>
        </div>
        <button onClick={descargar} className="boton-marca inline-flex items-center gap-2 rounded px-5 py-3 text-sm font-bold text-white">
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19h14" /></svg>
          Descargar CSV del entregable
        </button>
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ['Clientes evaluados', e.total_clientes.toLocaleString('es-PE')],
          ['Probabilidad media', pct(e.probabilidad_media * 100)],
          ['Mediana', pct(e.probabilidad_mediana * 100)],
          ['Percentil 90', pct(e.probabilidad_p90 * 100)],
        ].map(([t, v]) => (
          <div key={t} className="rounded-xl bg-fondo px-4 py-3">
            <dt className="text-xs text-niebla">{t}</dt>
            <dd className="font-display text-3xl font-bold tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <figure>
          <figcaption className="text-sm font-semibold">Cuántos clientes hay en cada rango de probabilidad</figcaption>
          <div className="mt-3 flex h-40 items-end gap-2 border-b border-linea" role="img" aria-label="Histograma de probabilidades">
            {e.histograma.map((h) => (
              <div key={h.rango} className="flex h-full flex-1 flex-col justify-end" title={`${h.rango}: ${h.cantidad} clientes`}>
                <span className="mb-1 text-center text-xs font-semibold tabular-nums">{h.cantidad}</span>
                <motion.div className="origin-bottom rounded-t bg-[#2F5BD3]" style={{ height: `${Math.max(2, (h.cantidad / maxHist) * 85)}%` }}
                  initial={{ scaleY: 0 }} whileInView={{ scaleY: 1 }} viewport={{ once: true }} transition={{ duration: 0.5, ease: SALIDA }} />
              </div>
            ))}
          </div>
          <div className="mt-1 flex gap-2 text-center text-[11px] text-niebla">{e.histograma.map((h) => <span key={h.rango} className="flex-1">{h.rango}</span>)}</div>
        </figure>
        <figure>
          <figcaption className="text-sm font-semibold">Clientes por nivel de riesgo</figcaption>
          <ul className="mt-3 space-y-3">
            {e.por_nivel.map((n) => (
              <li key={n.nivel} title={`${n.nivel}: ${n.cantidad} clientes`}>
                <div className="flex items-baseline justify-between text-sm">
                  <span className="flex items-center gap-2"><span className="size-2.5 rounded-full" style={{ background: NIVELES[n.nivel] }} />{n.nivel}</span>
                  <span className="tabular-nums"><b>{n.cantidad}</b> <span className="text-niebla">({pct(n.porcentaje)})</span></span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-gris-claro">
                  <div className="barra h-full w-full rounded-full" style={{ background: NIVELES[n.nivel], transform: `scaleX(${n.porcentaje / 100})` }} />
                </div>
              </li>
            ))}
          </ul>
        </figure>
      </div>

      <div className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-semibold">Registros del entregable, de mayor a menor probabilidad</p>
          <input value={busqueda} onChange={(ev) => { setBusqueda(ev.target.value); setVisibles(25) }} placeholder="Buscar por código de cliente"
            aria-label="Buscar por código de cliente" className="w-64 rounded-lg border border-linea bg-fondo px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#85C8FF]" />
        </div>
        <div className="mt-3 overflow-x-auto rounded-xl ring-1 ring-linea">
          <table className="w-full text-left text-sm">
            <thead className="bg-gris-claro text-xs text-niebla">
              <tr><th className="px-4 py-2.5 font-semibold">codigo_cliente</th><th className="px-4 py-2.5 font-semibold">fecha_corte</th><th className="px-4 py-2.5 text-right font-semibold">probabilidad</th><th className="px-4 py-2.5 font-semibold">Nivel</th></tr>
            </thead>
            <tbody className="divide-y divide-linea tabular-nums">
              {filtrados.slice(0, visibles).map((r) => (
                <tr key={r.codigo_cliente} className="hover:bg-fondo">
                  <td className="px-4 py-2 font-semibold">{r.codigo_cliente}</td>
                  <td className="px-4 py-2 text-niebla">{r.fecha_corte}</td>
                  <td className="px-4 py-2 text-right">{Number(r.probabilidad).toFixed(4)}</td>
                  <td className="px-4 py-2"><span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full" style={{ background: NIVELES[r.nivel_riesgo] }} />{r.nivel_riesgo}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex items-center justify-between text-sm text-niebla">
          <span>Mostrando {Math.min(visibles, filtrados.length)} de {filtrados.length}</span>
          {visibles < filtrados.length && (
            <button onClick={() => setVisibles((v) => v + 50)} className="rounded px-4 py-2 font-bold text-tinta ring-1 ring-tinta hover:bg-fondo">Mostrar 50 más</button>
          )}
        </div>
      </div>
    </div>
  )
}

export default function Resultados() {
  const maxZona = 30
  return (
    <div className="space-y-16">
      <div className="max-w-3xl">
        <h1 className="font-display text-4xl font-extrabold leading-tight">Resultados del reto</h1>
        <p className="mt-2 text-lg text-niebla">
          El entregable obligatorio, lo que lograron el modelo y Compa, y los hallazgos que cambian la operación del leasing.
          Análisis sobre {ALCANCE.contratos} contratos, {ALCANCE.cuotas.toLocaleString('es-PE')} cuotas y {ALCANCE.diasGps.toLocaleString('es-PE')} días de GPS.
        </p>
      </div>

      <section>
        <Titulo id="resultados-entregable" titulo="Entregable de predicciones" texto="La probabilidad de que cada cliente llegue a 7 o más días de atraso en las dos semanas siguientes, con la plantilla oficial." />
        <Entregable />
      </section>

      <section>
        <Titulo id="resultados-impacto" titulo="Impacto en la operación" texto={ALCANCE.validacion} />
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {IMPACTO.map((it) => (
            <li key={it.titulo} className="rounded-xl bg-white p-5">
              <p className="font-display text-4xl font-extrabold text-marca">{it.cifra}</p>
              <p className="mt-1 font-semibold leading-snug">{it.titulo}</p>
              <p className="mt-2 text-sm text-niebla">{it.detalle}</p>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <Titulo id="resultados-hallazgos" titulo="Hallazgos que cambian la forma de cobrar"
          texto={`Tasa de atraso de 7 o más días en cada grupo. La tasa base de la flota es ${pct(ALCANCE.tasaBase)}.`} />
        <ul className="mb-4 flex gap-5 text-sm text-niebla" aria-label="Leyenda">
          <li className="flex items-center gap-2"><span className="size-3 rounded-full" style={{ background: RIESGO }} />Con la señal</li>
          <li className="flex items-center gap-2"><span className="size-3 rounded-full" style={{ background: REFERENCIA }} />Referencia</li>
        </ul>
        <ul className="grid gap-4 lg:grid-cols-2">
          {COMPARACIONES.map((c) => (
            <li key={c.id} className="flex flex-col rounded-xl bg-white p-5">
              <p className="text-xs font-semibold text-niebla">{c.dominio}</p>
              <p className="font-display text-xl font-bold leading-snug">{c.titulo}</p>
              <div className="mt-4 space-y-3">
                <Barra valor={c.riesgo.tasa} color={RIESGO} etiqueta={c.riesgo.etiqueta} ayuda={c.riesgo.n ? `${c.riesgo.n.toLocaleString('es-PE')} cuotas` : undefined} />
                <Barra valor={c.referencia.tasa} color={REFERENCIA} etiqueta={c.referencia.etiqueta} ayuda={c.referencia.n ? `${c.referencia.n.toLocaleString('es-PE')} cuotas` : undefined} />
              </div>
              <p className="mt-4 text-sm leading-relaxed">{c.lectura}</p>
              <p className="mt-auto pt-3 text-sm font-semibold text-marca">{c.compa}</p>
            </li>
          ))}
        </ul>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <figure className="rounded-xl bg-white p-5">
            <figcaption className="font-display text-xl font-bold">Atraso por zona de operación</figcaption>
            <p className="text-xs text-niebla">Tasas agregadas por macro-zona. La web nunca muestra ubicaciones de un conductor.</p>
            <div className="mt-4 space-y-3">
              {ZONAS.map((z) => <Barra key={z.zona} valor={z.tasa} maximo={maxZona} color={REFERENCIA} etiqueta={z.zona} />)}
            </div>
            <p className="mt-4 text-sm leading-relaxed">{CAMBIO_ZONA}</p>
          </figure>
          <figure className="rounded-xl bg-white p-5">
            <figcaption className="font-display text-xl font-bold">Alerta temprana en quien venía al día</figcaption>
            <p className="text-xs text-niebla">Tasa de primer atraso. Aquí el historial de pagos todavía no muestra nada.</p>
            <div className="mt-4 space-y-5">
              {AL_DIA.map((a) => (
                <div key={a.titulo}>
                  <p className="mb-2 text-sm font-semibold">{a.titulo}</p>
                  <div className="space-y-2">
                    <Barra valor={a.riesgo} maximo={20} color={RIESGO} etiqueta="Con la señal" />
                    <Barra valor={a.referencia} maximo={20} color={REFERENCIA} etiqueta="Sin la señal" />
                  </div>
                </div>
              ))}
            </div>
          </figure>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="rounded-xl bg-white p-5">
          <h2 className="font-display text-xl font-bold">Atraso real según la gestión que recomendó Compa</h2>
          <p className="text-xs text-niebla">Semanas 42 y 43: la llamada humana se concentra donde el riesgo es real.</p>
          <table className="mt-4 w-full text-sm">
            <thead className="text-left text-xs text-niebla"><tr><th className="pb-2 font-semibold">Gestión</th><th className="pb-2 text-right font-semibold">Contratos</th><th className="w-2/5 pb-2 pl-4 font-semibold">Atraso real</th></tr></thead>
            <tbody className="tabular-nums">
              {POR_GESTION.map((g) => (
                <tr key={g.gestion} className="border-t border-linea">
                  <td className="py-2">{g.gestion}</td>
                  <td className="py-2 text-right">{g.contratos}</td>
                  <td className="py-2 pl-4">
                    <span className="flex items-center gap-2">
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-gris-claro"><span className="barra block h-full w-full rounded-full bg-[#2F5BD3]" style={{ transform: `scaleX(${g.atraso / 100})` }} /></span>
                      <b className="w-10 text-right">{g.atraso} %</b>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="rounded-xl bg-white p-5">
          <h2 className="font-display text-xl font-bold">Lo que se descartó</h2>
          <p className="text-xs text-niebla">Señales que se probaron y no anticipan la mora.</p>
          <ul className="mt-4 space-y-2.5 text-sm">
            {DESCARTADAS.map((d) => <li key={d} className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-niebla" />{d}</li>)}
          </ul>
          <p className="mt-6 border-t border-linea pt-4 text-xs leading-relaxed text-niebla">
            Fuentes: análisis del Bloque 1 en analisis-data/ y presentacion/INDICADORES_IMPACTO_FINANCIERO.md. Son cinco semanas de un solo periodo: deben confirmarse con el piloto.
          </p>
        </div>
      </section>
    </div>
  )
}
