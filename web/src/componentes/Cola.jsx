import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Search, Smartphone, UserCheck } from 'lucide-react'
import { COLOR_NIVEL, Nivel, Placa, claveAlerta, porcentaje } from './comunes.jsx'
import { EtiquetaEstado } from './Seguimiento.jsx'
import {
  CATEGORIAS_ATENCION,
  SEMANAS_VENTANA,
  TEXTOS_COLA,
  categoriaDeCuota,
  claveCuota,
  formatearFechaCorta,
  semanaDeCuota,
} from '../radar.js'

const EASE_OUT = [0.22, 1, 0.36, 1]
const FILTROS_CASOS = ['Todos', 'Pendientes', 'Crítico', 'Preventivo', 'Cerrados']
const POR_PAGINA = 18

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

function filtrarAlertas(alertas, filtro, seguimiento, busqueda) {
  const estado = (a) => seguimiento[claveAlerta(a)]?.estado ?? 'pendiente'
  let lista = alertas
  if (filtro === 'Pendientes') lista = lista.filter((a) => estado(a) === 'pendiente')
  else if (filtro === 'Cerrados') lista = lista.filter((a) => estado(a) === 'cerrado')
  else if (filtro === 'Crítico') lista = lista.filter((a) => a.nivel_riesgo === 'Crítico')
  else if (filtro === 'Preventivo') lista = lista.filter((a) => a.nivel_riesgo === 'Preventivo')

  const q = busqueda.trim().toLowerCase()
  if (!q) return lista
  return lista.filter(
    (a) =>
      String(a.codigo_cliente ?? '').toLowerCase().includes(q) ||
      String(a.codigo_unidad ?? '').toLowerCase().includes(q) ||
      String(a.motivo_principal ?? '').toLowerCase().includes(q) ||
      String(a.gestion ?? '').toLowerCase().includes(q),
  )
}

function ColaCasos({ alertas, seleccion, onSeleccionar, aprobados = {}, acuerdos = {}, seguimiento = {}, filtro, onFiltro }) {
  const [busqueda, setBusqueda] = useState('')
  const vista = useMemo(
    () => filtrarAlertas(alertas, filtro, seguimiento, busqueda),
    [alertas, filtro, seguimiento, busqueda],
  )

  return (
    <section aria-labelledby="titulo-cola" className="flex min-h-0 flex-col rounded-3xl border border-white/70 bg-white/85 p-5 shadow-[0_24px_60px_-40px_rgba(7,15,63,.35)] backdrop-blur-md sm:p-6">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="titulo-cola" className="font-display text-2xl font-semibold text-tinta">
            {TEXTOS_COLA.tituloCasos}
          </h2>
          <p className="text-sm text-niebla">{TEXTOS_COLA.subtituloCasos}</p>
        </div>
        <div className="relative w-full sm:w-56">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-3.5 -translate-y-1/2 text-niebla" />
          <input
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder={TEXTOS_COLA.buscarCasosPlaceholder}
            aria-label={TEXTOS_COLA.buscarCasosPlaceholder}
            className="w-full rounded-full border border-tinta/12 bg-fondo py-1.5 pr-4 pl-9 text-xs outline-none transition-shadow focus:ring-2 focus:ring-[#85C8FF]"
          />
        </div>
      </div>

      <div className="mb-4 flex max-w-full overflow-x-auto rounded-full bg-fondo p-1 ring-1 ring-linea [scrollbar-width:none]" role="tablist" aria-label="Filtrar cola">
        {FILTROS_CASOS.map((f) => (
          <button
            key={f}
            type="button"
            role="tab"
            aria-selected={filtro === f}
            onClick={() => onFiltro(f)}
            className={`relative min-h-9 shrink-0 cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors sm:min-h-0 ${
              filtro === f ? 'text-white' : 'text-niebla hover:text-tinta'
            }`}
          >
            {filtro === f && (
              <motion.span
                layoutId="casos-filtro-activo"
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                className="absolute inset-0 rounded-full bg-tinta"
              />
            )}
            <span className="relative z-10">{f}</span>
          </button>
        ))}
      </div>

      <ol className="barra-scroll -mr-1 max-h-[38rem] space-y-2.5 overflow-y-auto pr-1">
        {vista.length === 0 && (
          <li className="rounded-2xl border border-linea bg-fondo/60 p-6 text-center text-sm text-niebla">
            {TEXTOS_COLA.vacioCasos}
          </li>
        )}
        <AnimatePresence initial={false}>
          {vista.map((a) => {
            const clave = claveAlerta(a)
            const activa = clave === seleccion
            const cerrado = seguimiento[clave]?.estado === 'cerrado'
            const pct = porcentaje(a.probabilidad_atraso)
            return (
              <motion.li
                key={clave}
                layout
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: cerrado ? 0.58 : 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: EASE_OUT }}
              >
                <button
                  type="button"
                  onClick={() => onSeleccionar(clave)}
                  aria-current={activa}
                  className={`group flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border p-3 text-left transition-all active:scale-[0.99] ${
                    activa
                      ? 'border-marca/35 bg-white shadow-sm ring-1 ring-marca/20'
                      : 'border-tinta/8 bg-white/80 hover:border-tinta/20 hover:bg-white hover:shadow-xs'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="font-display text-sm font-semibold text-niebla tabular-nums">
                      {a.orden_atencion}
                    </span>
                    <Placa codigo={a.codigo_cliente || a.codigo_unidad} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-tinta">{a.gestion}</p>
                      <p className="hidden truncate text-xs text-niebla sm:block">{a.motivo_principal}</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2.5">
                    {seguimiento[clave] && seguimiento[clave].estado !== 'pendiente' ? (
                      <EtiquetaEstado estado={seguimiento[clave].estado} />
                    ) : acuerdos[clave] ? (
                      <span className="rounded-full bg-[#FEF6E7] px-2.5 py-0.5 text-[11px] font-semibold text-[#B54708]">
                        Respondió
                      </span>
                    ) : aprobados[clave] ? (
                      <span className="rounded-full bg-[#ECFDF3] px-2.5 py-0.5 text-[11px] font-semibold text-[#067647]">
                        Aprobado
                      </span>
                    ) : (
                      <Nivel nivel={a.nivel_riesgo} />
                    )}
                    <div className="w-16 text-right">
                      <span
                        className="block font-display text-sm font-semibold tabular-nums"
                        style={{ color: COLOR_NIVEL[a.nivel_riesgo] }}
                      >
                        {pct}
                      </span>
                      <span className="mt-1 block h-1 overflow-hidden rounded-full bg-fondo">
                        <motion.span
                          initial={{ width: 0 }}
                          animate={{ width: pct.replace(' ', '') }}
                          transition={{ duration: 0.55, ease: EASE_OUT }}
                          className="block h-full rounded-full"
                          style={{ background: COLOR_NIVEL[a.nivel_riesgo] }}
                        />
                      </span>
                    </div>
                  </div>
                </button>
              </motion.li>
            )
          })}
        </AnimatePresence>
      </ol>
    </section>
  )
}

export default function Cola({
  cuotas,
  alertas,
  seleccion,
  onSeleccionar,
  semana = 'todas',
  onSemana,
  categoria = 'todas',
  onCategoria,
  busqueda = '',
  onBusqueda,
  onAbrirCaso,
  onVerCelular,
  aprobados,
  acuerdos,
  seguimiento,
  filtro,
  onFiltro,
}) {
  const [pagina, setPagina] = useState(1)

  const cuotasFiltradas = useMemo(() => {
    if (!cuotas) return []
    const q = busqueda.trim().toLowerCase()
    return cuotas.filter((item) => {
      if (semana !== 'todas' && semanaDeCuota(item) !== semana) return false
      if (categoria !== 'todas' && categoriaDeCuota(item).id !== categoria) return false
      if (!q) return true
      return (
        String(item.codigo_cliente).toLowerCase().includes(q) ||
        String(item.n_cuota).includes(q)
      )
    })
  }, [cuotas, semana, categoria, busqueda])

  if (!cuotas && alertas) {
    return (
      <ColaCasos
        alertas={alertas}
        seleccion={seleccion}
        onSeleccionar={onSeleccionar}
        aprobados={aprobados}
        acuerdos={acuerdos}
        seguimiento={seguimiento}
        filtro={filtro}
        onFiltro={onFiltro}
      />
    )
  }

  const totalPaginas = Math.max(1, Math.ceil(cuotasFiltradas.length / POR_PAGINA))
  const paginaActual = Math.min(pagina, totalPaginas)
  const inicio = (paginaActual - 1) * POR_PAGINA
  const visibles = cuotasFiltradas.slice(inicio, inicio + POR_PAGINA)
  const indices = paginasVisibles(paginaActual, totalPaginas)

  return (
    <section
      id="cola-prioritaria"
      aria-labelledby="titulo-cola"
      className="rounded-3xl border border-white/70 bg-white/85 p-6 shadow-[0_24px_60px_-40px_rgba(7,15,63,.35)] backdrop-blur-md lg:p-8"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-marca/15 bg-marca-suave px-3 py-1 text-[11px] font-bold text-marca">
            {TEXTOS_COLA.etiqueta}
          </span>
          <h2 id="titulo-cola" className="mt-2.5 font-display text-2xl font-semibold tracking-[-0.03em] text-tinta sm:text-3xl">
            {TEXTOS_COLA.tituloVivo}
          </h2>
          <p className="mt-1 text-sm text-niebla">{TEXTOS_COLA.subtituloVivo}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-full bg-fondo p-1 ring-1 ring-tinta/10" role="group" aria-label="Filtrar por semana">
            {SEMANAS_VENTANA.map((s) => {
              const activa = semana === s.id
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    onSemana?.(s.id)
                    setPagina(1)
                  }}
                  aria-pressed={activa}
                  className={`relative cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    activa ? 'text-white' : 'text-niebla hover:text-tinta'
                  }`}
                >
                  {activa && (
                    <motion.span
                      layoutId="cola-semana-activa"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-tinta"
                    />
                  )}
                  <span className="relative z-10">{s.etiqueta}</span>
                </button>
              )
            })}
          </div>

          <div className="rounded-full border border-tinta/10 bg-fondo px-3.5 py-1.5 text-xs tabular-nums text-niebla">
            <b className="text-tinta">{cuotasFiltradas.length}</b> {TEXTOS_COLA.cuotas}
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-3 border-t border-tinta/10 pt-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por categoría de atención">
          <button
            type="button"
            onClick={() => {
              onCategoria?.('todas')
              setPagina(1)
            }}
            aria-pressed={categoria === 'todas'}
            className={`relative cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              categoria === 'todas'
                ? 'text-white'
                : 'border border-tinta/10 bg-fondo text-niebla hover:text-tinta'
            }`}
          >
            {categoria === 'todas' && (
              <motion.span
                layoutId="cola-categoria-activa"
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                className="absolute inset-0 rounded-full bg-tinta"
              />
            )}
            <span className="relative z-10">{TEXTOS_COLA.todasCategorias}</span>
          </button>

          {CATEGORIAS_ATENCION.map((cat) => {
            const activa = categoria === cat.id
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  onCategoria?.(activa ? 'todas' : cat.id)
                  setPagina(1)
                }}
                aria-pressed={activa}
                className={`relative inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  activa
                    ? 'text-white'
                    : 'border border-tinta/10 bg-fondo text-niebla hover:text-tinta'
                }`}
              >
                {activa && (
                  <motion.span
                    layoutId="cola-categoria-activa"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-tinta"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-full" style={{ background: cat.color }} />
                  {cat.etiqueta}
                </span>
              </button>
            )
          })}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-3.5 -translate-y-1/2 text-niebla" />
          <input
            value={busqueda}
            onChange={(e) => {
              onBusqueda?.(e.target.value)
              setPagina(1)
            }}
            placeholder={TEXTOS_COLA.buscarPlaceholder}
            aria-label={TEXTOS_COLA.buscarPlaceholder}
            className="w-full rounded-full border border-tinta/12 bg-fondo py-2 pr-4 pl-9 text-xs outline-none transition-shadow focus:ring-2 focus:ring-[#85C8FF]"
          />
        </div>
      </div>

      {visibles.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-tinta/10 bg-fondo/60 p-8 text-center text-sm text-niebla">
          {TEXTOS_COLA.vacio}
        </div>
      ) : (
        <ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout" initial={false}>
            {visibles.map((item, idx) => {
              const clave = claveCuota(item)
              const activa = clave === seleccion
              const cat = categoriaDeCuota(item)
              const riesgoPct = Math.round(Number(item.probabilidad) * 100)
              const autoPct = Math.round(Number(item.prob_autoregularizacion_3d) * 100)

              return (
                <motion.li
                  key={clave}
                  layout
                  initial={{ opacity: 0, y: 14, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.28, delay: Math.min(idx * 0.025, 0.25), ease: EASE_OUT }}
                  whileHover={{ y: -2, transition: { duration: 0.16, ease: EASE_OUT } }}
                  className={`flex flex-col justify-between rounded-2xl border p-4 transition-shadow ${
                    activa
                      ? 'border-marca/40 bg-white shadow-md ring-2 ring-marca/15'
                      : 'border-tinta/8 bg-white shadow-xs hover:border-tinta/20 hover:shadow-md'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSeleccionar?.(clave)}
                    className="w-full cursor-pointer text-left outline-none"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-display text-base font-semibold text-tinta">
                          {item.codigo_cliente}
                        </p>
                        <p className="text-xs text-niebla">
                          {TEXTOS_COLA.cuotaEtiqueta} {item.n_cuota} · {TEXTOS_COLA.venceEtiqueta} {formatearFechaCorta(item.fecha_esperada)}
                        </p>
                      </div>
                      <span
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${cat.fondoSuave} ${cat.textoClase} ${cat.bordeClase}`}
                      >
                        <span className="size-1.5 rounded-full" style={{ background: cat.colorTexto }} />
                        {cat.etiquetaCorta}
                      </span>
                    </div>

                    <div className="mt-3.5">
                      <div className="flex items-baseline justify-between text-xs">
                        <span className="text-niebla">{TEXTOS_COLA.riesgoEtiqueta}</span>
                        <span className="font-display text-sm font-semibold tabular-nums" style={{ color: cat.colorTexto }}>
                          {riesgoPct} %
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-fondo">
                        <motion.div
                          initial={{ width: 0 }}
                          whileInView={{ width: `${riesgoPct}%` }}
                          viewport={{ once: true, amount: 0.2 }}
                          transition={{ duration: 0.65, delay: Math.min(idx * 0.02, 0.2), ease: EASE_OUT }}
                          className="h-full rounded-full"
                          style={{ background: cat.color }}
                        />
                      </div>
                    </div>

                    <dl className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-fondo/80 px-3 py-2 text-xs">
                      <div>
                        <dt className="text-[11px] text-niebla">{TEXTOS_COLA.atrasoEtiqueta}</dt>
                        <dd className="font-display font-semibold text-tinta tabular-nums">
                          {Number(item.dias_atraso_esperados).toFixed(1)} días
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] text-niebla">{TEXTOS_COLA.autoRegEtiqueta}</dt>
                        <dd className="font-display font-semibold text-[#067647] tabular-nums">
                          {autoPct} %
                        </dd>
                      </div>
                    </dl>
                  </button>

                  <div className="mt-3 flex items-center gap-2 border-t border-tinta/8 pt-3">
                    <button
                      type="button"
                      onClick={() => onAbrirCaso?.(item.codigo_cliente)}
                      className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-tinta/12 bg-fondo px-3 py-1.5 text-xs font-semibold text-tinta transition-colors hover:bg-tinta hover:text-white"
                    >
                      <UserCheck className="size-3.5" />
                      {TEXTOS_COLA.botonCasos}
                    </button>
                    <button
                      type="button"
                      onClick={() => onVerCelular?.(item.codigo_cliente)}
                      className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-tinta/12 bg-fondo px-3 py-1.5 text-xs font-semibold text-tinta transition-colors hover:bg-marca hover:text-white"
                    >
                      <Smartphone className="size-3.5" />
                      {TEXTOS_COLA.botonCelular}
                    </button>
                  </div>
                </motion.li>
              )
            })}
          </AnimatePresence>
        </ol>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-tinta/10 pt-4 text-xs text-niebla">
        <span className="tabular-nums">
          {cuotasFiltradas.length === 0
            ? '0 de 0 cuotas'
            : `${TEXTOS_COLA.mostrandoDe} ${inicio + 1}–${Math.min(inicio + POR_PAGINA, cuotasFiltradas.length)} ${TEXTOS_COLA.de} ${cuotasFiltradas.length} ${TEXTOS_COLA.cuotas}`}
        </span>
        {totalPaginas > 1 && (
          <nav aria-label="Paginación de la cola de atención" className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              disabled={paginaActual === 1}
              onClick={() => setPagina((p) => Math.max(1, p - 1))}
              className="cursor-pointer rounded-full border border-tinta/10 bg-fondo px-3 py-1 text-[11px] font-semibold text-tinta transition-colors hover:bg-acento/20 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Anterior
            </button>
            {indices.map((item, idx) =>
              item === '...' ? (
                <span key={`sep-${idx}`} className="px-1.5 text-[11px] text-niebla">
                  …
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  onClick={() => setPagina(item)}
                  aria-current={item === paginaActual ? 'page' : undefined}
                  className={`min-w-7 cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-semibold tabular-nums transition-colors ${
                    item === paginaActual
                      ? 'bg-tinta text-white'
                      : 'border border-tinta/10 bg-fondo text-tinta hover:bg-acento/20'
                  }`}
                >
                  {item}
                </button>
              ),
            )}
            <button
              type="button"
              disabled={paginaActual === totalPaginas}
              onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
              className="cursor-pointer rounded-full border border-tinta/10 bg-fondo px-3 py-1 text-[11px] font-semibold text-tinta transition-colors hover:bg-acento/20 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Siguiente
            </button>
          </nav>
        )}
      </div>
    </section>
  )
}
