// PÁGINA FINALIZADA: Resultados y Hallazgos cerrados tras validación de negocio y terminología del Excel.
// No modificar en próximas iteraciones del frontend.
import { useEffect, useMemo, useState } from 'react'
import { motion } from 'motion/react'
import { csvDesdeRegistros, obtenerEntregable } from '../api.js'
import { AL_DIA, ALCANCE, CAMBIO_ZONA, COMPARACIONES, IMPACTO, ZONAS } from '../hallazgos.js'
import { InteractiveHoverButton } from '@/components/ui/interactive-hover-button'

// Paleta validada (scripts/validate_palette.js, modo claro): riesgo y referencia.
const RIESGO = '#D9480F'
const REFERENCIA = '#2F5BD3'
const NIVELES = { 'Crítico': '#B42318', Alto: '#B54708', Moderado: '#2F5BD3', Bajo: '#7D88AD' }
const SALIDA = [0.23, 1, 0.32, 1]
const pct = (v, d = 1) => `${Number(v).toFixed(d)}%`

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

const POR_PAGINA = 25

function paginasVisibles(actual, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  const lista = [1]
  if (actual > 3) lista.push('...')
  for (let p = Math.max(2, actual - 1); p <= Math.min(total - 1, actual + 1); p += 1) {
    lista.push(p)
  }
  if (actual < total - 2) lista.push('...')
  lista.push(total)
  return lista
}

function Entregable() {
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [pagina, setPagina] = useState(1)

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

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA))
  const paginaActual = Math.min(pagina, totalPaginas)
  const inicio = (paginaActual - 1) * POR_PAGINA
  const filasPagina = filtrados.slice(inicio, inicio + POR_PAGINA)
  const indices = paginasVisibles(paginaActual, totalPaginas)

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
        <InteractiveHoverButton onClick={descargar} className="w-auto px-7 py-3 text-sm font-bold">
          Descargar CSV del entregable
        </InteractiveHoverButton>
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
          <input value={busqueda} onChange={(ev) => { setBusqueda(ev.target.value); setPagina(1) }} placeholder="Buscar por código de cliente"
            aria-label="Buscar por código de cliente" className="w-64 rounded-lg border border-linea bg-fondo px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#85C8FF]" />
        </div>
        <div className="mt-3 overflow-x-auto rounded-xl ring-1 ring-linea">
          <table className="w-full text-left text-sm">
            <thead className="bg-gris-claro text-xs text-niebla">
              <tr>
                <th className="px-4 py-2.5 font-semibold text-tinta">codigo_cliente</th>
                <th className="px-4 py-2.5 font-semibold text-tinta">fecha_corte</th>
                <th className="px-4 py-2.5 text-right font-semibold text-tinta">probabilidad</th>
                <th className="px-4 py-2.5 font-semibold">Nivel</th>
                <th className="px-4 py-2.5 font-semibold">Cupo 20 %</th>
                <th className="px-4 py-2.5 font-semibold">Situación</th>
                <th className="px-4 py-2.5 font-semibold">Acción sugerida</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-linea tabular-nums">
              {filasPagina.map((r) => (
                <tr key={r.codigo_cliente} className="hover:bg-fondo">
                  <td className="px-4 py-2.5 font-semibold text-tinta">{r.codigo_cliente}</td>
                  <td className="px-4 py-2.5 text-tinta/80">{r.fecha_corte}</td>
                  <td className="px-4 py-2.5 text-right font-bold text-[#0B1FA0]">{Number(r.probabilidad).toFixed(4)}</td>
                  <td className="px-4 py-2.5 text-xs text-niebla">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="size-2 rounded-full" style={{ background: NIVELES[r.nivel_riesgo] }} />{r.nivel_riesgo}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-xs">
                    <span className={`rounded-full px-2 py-0.5 font-medium ${r.en_cupo_20 === 'Top 20 %' ? 'bg-acento/20 text-tinta' : 'bg-gris-claro text-niebla'}`}>
                      {r.en_cupo_20 || '—'}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-xs text-niebla">{r.situacion_previa || '—'}</td>
                  <td className="px-4 py-2.5 text-xs text-niebla">{r.accion_sugerida || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-niebla">
          <span>
            {filtrados.length === 0
              ? '0 de 0 registros'
              : `Mostrando ${inicio + 1}–${Math.min(inicio + POR_PAGINA, filtrados.length)} de ${filtrados.length}`}
          </span>
          {totalPaginas > 1 && (
            <nav aria-label="Paginación de predicciones" className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                disabled={paginaActual === 1}
                onClick={() => setPagina((p) => Math.max(1, p - 1))}
                className="cursor-pointer rounded-lg border border-linea bg-fondo px-2.5 py-1.5 text-xs font-semibold text-tinta transition-colors hover:bg-gris-claro disabled:cursor-not-allowed disabled:opacity-40"
              >
                Anterior
              </button>
              {indices.map((item, idx) =>
                item === '...' ? (
                  <span key={`sep-${idx}`} className="px-2 text-xs text-niebla">…</span>
                ) : (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setPagina(item)}
                    aria-current={item === paginaActual ? 'page' : undefined}
                    className={`min-w-8 cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-semibold tabular-nums transition-colors ${
                      item === paginaActual
                        ? 'bg-tinta text-white'
                        : 'border border-linea bg-fondo text-tinta hover:bg-gris-claro'
                    }`}
                  >
                    {item}
                  </button>
                )
              )}
              <button
                type="button"
                disabled={paginaActual === totalPaginas}
                onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
                className="cursor-pointer rounded-lg border border-linea bg-fondo px-2.5 py-1.5 text-xs font-semibold text-tinta transition-colors hover:bg-gris-claro disabled:cursor-not-allowed disabled:opacity-40"
              >
                Siguiente
              </button>
            </nav>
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
      <header className="rounded-3xl border border-tinta/10 bg-white p-6 shadow-[0_18px_45px_-30px_rgba(7,15,63,.3)] sm:p-8 lg:p-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-fondo px-3 py-1 text-xs font-semibold text-tinta">
              <span className="size-1.5 rounded-full bg-acento" />
              Millennium · Lizzo
            </span>
            <h1 className="mt-4 font-display text-3xl font-extrabold leading-tight sm:text-4xl">
              Resultados e impacto <span className="resalte">en el negocio</span>
            </h1>
            <p className="mt-3 text-base leading-relaxed text-niebla sm:text-lg">
              Predicciones listas para cobranzas, efectividad real en la cartera y hallazgos operativos para tomar mejores decisiones de leasing.
            </p>
          </div>

          <dl className="grid grid-cols-3 gap-2.5 sm:gap-3 lg:shrink-0">
            {[
              [ALCANCE.contratos.toLocaleString('es-PE'), 'Contratos'],
              [ALCANCE.cuotas.toLocaleString('es-PE'), 'Cuotas'],
              [ALCANCE.diasGps.toLocaleString('es-PE'), 'Días GPS'],
            ].map(([valor, etiqueta]) => (
              <div key={etiqueta} className="rounded-2xl border border-tinta/5 bg-fondo px-3.5 py-3 text-center sm:px-5">
                <dt className="text-[11px] font-medium text-niebla sm:text-xs">{etiqueta}</dt>
                <dd className="mt-0.5 font-display text-xl font-extrabold tabular-nums text-tinta sm:text-2xl">{valor}</dd>
              </div>
            ))}
          </dl>
        </div>

        <nav aria-label="Secciones de resultados" className="mt-6 flex flex-wrap gap-2 border-t border-tinta/10 pt-4">
          {[
            ['resultados-entregable', 'Predicciones por cliente'],
            ['resultados-impacto', 'Impacto en la operación'],
            ['resultados-hallazgos', 'Hallazgos del negocio'],
          ].map(([id, texto]) => (
            <button
              key={id}
              type="button"
              onClick={() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
              className="cursor-pointer rounded-full border border-tinta/10 bg-fondo px-3.5 py-1.5 text-xs font-semibold text-tinta transition-colors hover:bg-acento/25"
            >
              {texto}
            </button>
          ))}
        </nav>
      </header>

      <section>
        <Titulo id="resultados-entregable" titulo="Predicciones por cliente" texto="Probabilidad de que cada contrato alcance 7 o más días de atraso en las próximas dos semanas, lista para gestión y descarga." />
        <Entregable />
      </section>

      <section>
        <div id="resultados-impacto" className="mb-6 scroll-mt-24">
          <h2 className="font-display text-3xl font-bold leading-tight">Impacto en la operación</h2>
          <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-tinta/10 bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="rounded-xl bg-fondo px-3.5 py-2">
                <p className="font-bold text-tinta">Entrenamiento: hasta semana 41</p>
                <p className="mt-0.5 text-[11px] text-niebla">Hasta el 11 de octubre</p>
              </div>
              <span aria-hidden className="font-semibold text-niebla">→</span>
              <div className="rounded-xl bg-acento/25 px-3.5 py-2">
                <p className="font-bold text-tinta">Evaluación: semanas 42 y 43</p>
                <p className="mt-0.5 text-[11px] text-tinta/75">Del 12 al 25 de octubre</p>
              </div>
            </div>
            <dl className="flex flex-wrap gap-2 text-xs">
              {[
                ['994', 'cuotas evaluadas'],
                ['232', 'atrasos observados'],
                ['Solo historial previo', 'a la fecha esperada'],
              ].map(([dato, desc]) => (
                <div key={dato} className="inline-flex items-center gap-1.5 rounded-full bg-fondo px-3 py-1">
                  <dt className="font-bold tabular-nums text-tinta">{dato}</dt>
                  <dd className="text-niebla">{desc}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {IMPACTO.map((it) => (
            <li key={it.titulo} className="flex flex-col rounded-2xl border border-tinta/5 bg-white p-5">
              <div className="flex items-start justify-between gap-2">
                <p className="font-display text-3xl font-extrabold tabular-nums text-marca sm:text-4xl">{it.cifra}</p>
                <span className="shrink-0 rounded-full bg-[#ECFDF3] px-2.5 py-1 text-xs font-bold text-[#067647]">{it.delta}</span>
              </div>
              <p className="mt-2 min-h-[2.75rem] font-semibold leading-snug text-tinta">{it.titulo}</p>

              <div className="mt-4 space-y-2 border-t border-linea pt-3 text-xs">
                <div>
                  <div className="flex justify-between gap-2">
                    <span className="font-semibold text-tinta">{it.compa.etiqueta || 'Compa'}</span>
                    <span className="font-bold tabular-nums text-marca">{it.compa.texto}</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-gris-claro">
                    <div className="h-full rounded-full bg-[#2F5BD3]" style={{ width: `${Math.min(100, it.compa.valor)}%` }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between gap-2 text-niebla">
                    <span>{it.base.etiqueta}</span>
                    <span className="tabular-nums">{it.base.texto}</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-gris-claro">
                    <div className="h-full rounded-full bg-[#94A3B8]" style={{ width: `${Math.min(100, it.base.valor)}%` }} />
                  </div>
                </div>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-niebla">{it.cierre}</p>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <div id="resultados-hallazgos" className="mb-6 scroll-mt-24">
          <h2 className="font-display text-3xl font-bold leading-tight">Hallazgos que cambian la forma de cobrar</h2>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-tinta/10 bg-white p-4 sm:px-5">
            <dl className="flex flex-wrap gap-2 text-xs">
              {[
                [ALCANCE.cuotas.toLocaleString('es-PE'), 'cuotas analizadas'],
                [String(ALCANCE.contratos), 'contratos'],
              ].map(([dato, desc]) => (
                <div key={desc} className="inline-flex items-center gap-1.5 rounded-full bg-fondo px-3 py-1">
                  <dt className="font-bold tabular-nums text-tinta">{dato}</dt>
                  <dd className="text-niebla">{desc}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <ul className="grid gap-4 lg:grid-cols-2">
          {COMPARACIONES.map((c) => (
            <li key={c.id} className="flex flex-col rounded-2xl border border-tinta/5 bg-white p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-fondo px-2.5 py-0.5 text-xs font-semibold text-niebla">{c.dominio}</span>
                <span className="rounded-full bg-[#FFF1EB] px-2.5 py-0.5 text-xs font-bold tabular-nums text-[#C43B0A]">{c.factor}</span>
              </div>
              <p className="mt-2 font-display text-xl font-bold leading-snug text-tinta">{c.titulo}</p>
              <div className="mt-4 space-y-2.5 border-t border-linea pt-3">
                <p className="text-[11px] font-semibold text-niebla">Probabilidad observada de atraso de 7 o más días</p>
                <Barra valor={c.riesgo.tasa} color={RIESGO} etiqueta={c.riesgo.etiqueta} ayuda={c.riesgo.n ? `${c.riesgo.n.toLocaleString('es-PE')} cuotas` : undefined} />
                <Barra valor={c.referencia.tasa} color={REFERENCIA} etiqueta={c.referencia.etiqueta} ayuda={c.referencia.n ? `${c.referencia.n.toLocaleString('es-PE')} cuotas` : undefined} />
              </div>
              <p className="mt-3 text-sm leading-relaxed text-niebla">{c.lectura}</p>
              <div className="mt-3 rounded-xl border border-[#2F5BD3]/15 bg-[#F4F7FF] px-3.5 py-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wide text-[#2F5BD3]">Solución recomendada</p>
                <p className="mt-0.5 text-sm font-semibold text-marca">{c.compa}</p>
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <figure className="flex flex-col rounded-2xl border border-tinta/5 bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-fondo px-2.5 py-0.5 text-xs font-semibold text-niebla">GPS · Zonas</span>
              <span className="rounded-full bg-[#FFF1EB] px-2.5 py-0.5 text-xs font-bold tabular-nums text-[#C43B0A]">1.5× riesgo</span>
            </div>
            <figcaption className="mt-2 font-display text-xl font-bold leading-snug text-tinta">Atraso por macrozona de operación</figcaption>
            <div className="mt-4 space-y-2.5 border-t border-linea pt-3">
              <p className="text-[11px] font-semibold text-niebla">Probabilidad observada de atraso de 7 o más días</p>
              {ZONAS.map((z) => <Barra key={z.zona} valor={z.tasa} maximo={maxZona} color={REFERENCIA} etiqueta={z.zona} />)}
            </div>
            <div className="mt-4 rounded-xl border border-tinta/10 bg-fondo px-3.5 py-2.5">
              <p className="text-[11px] font-bold uppercase tracking-wide text-tinta/70">Cambio de zona</p>
              <p className="mt-0.5 text-sm leading-relaxed text-niebla">{CAMBIO_ZONA}</p>
            </div>
          </figure>

          <figure className="flex flex-col rounded-2xl border border-tinta/5 bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-fondo px-2.5 py-0.5 text-xs font-semibold text-niebla">GPS · Sin atrasos previos</span>
              <span className="rounded-full bg-[#FFF1EB] px-2.5 py-0.5 text-xs font-bold tabular-nums text-[#C43B0A]">1.5× riesgo</span>
            </div>
            <figcaption className="mt-2 font-display text-xl font-bold leading-snug text-tinta">Alerta temprana en clientes sin atrasos previos</figcaption>
            <div className="mt-4 space-y-4 border-t border-linea pt-3">
              <p className="text-[11px] font-semibold text-niebla">Probabilidad observada de primer atraso de 7 o más días</p>
              {AL_DIA.map((a) => (
                <div key={a.titulo}>
                  <p className="mb-2 text-sm font-semibold text-tinta">{a.titulo}</p>
                  <div className="space-y-2">
                    <Barra valor={a.riesgo} maximo={20} color={RIESGO} etiqueta={a.etiquetaRiesgo} />
                    <Barra valor={a.referencia} maximo={20} color={REFERENCIA} etiqueta={a.etiquetaRef} />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 rounded-xl border border-tinta/10 bg-fondo px-3.5 py-2.5">
              <p className="text-[11px] font-bold uppercase tracking-wide text-tinta/70">Por qué importa</p>
              <p className="mt-0.5 text-sm leading-relaxed text-niebla">
                En conductores que siempre pagaron a tiempo, el historial financiero aún no muestra señales; estas alertas permiten acompañar antes de su primer atraso.
              </p>
            </div>
          </figure>
        </div>
      </section>
    </div>
  )
}
