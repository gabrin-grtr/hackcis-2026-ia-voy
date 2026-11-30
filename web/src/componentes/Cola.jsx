import { COLOR_NIVEL, Placa, claveAlerta, porcentaje } from './comunes.jsx'
import { EtiquetaEstado } from './Seguimiento.jsx'

const FILTROS = ['Todos', 'Pendientes', 'Crítico', 'Preventivo', 'Cerrados']

function filtrar(alertas, filtro, seguimiento) {
  const estado = (a) => seguimiento[claveAlerta(a)]?.estado ?? 'pendiente'
  if (filtro === 'Pendientes') return alertas.filter((a) => estado(a) === 'pendiente')
  if (filtro === 'Cerrados') return alertas.filter((a) => estado(a) === 'cerrado')
  const alDia = (a) => String(a.carril_cliente).toLowerCase().startsWith('al d')
  if (filtro === 'Crítico') return alertas.filter((a) => a.nivel_riesgo === 'Crítico')
  if (filtro === 'Preventivo') return alertas.filter((a) => a.nivel_riesgo === 'Preventivo')
  if (filtro === 'Con mora previa') return alertas.filter((a) => !alDia(a))
  return alertas
}

export default function Cola({ alertas, seleccion, onSeleccionar, aprobados, acuerdos = {}, seguimiento = {}, filtro, onFiltro }) {
  const vista = filtrar(alertas, filtro, seguimiento)
  return (
    <section aria-labelledby="titulo-cola" className="flex min-h-0 flex-col">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="titulo-cola" className="font-display text-2xl font-semibold">Cola del día</h2>
          <p className="text-sm text-niebla">Ordenada por prioridad de atención.</p>
        </div>
        <div className="flex max-w-full overflow-x-auto rounded-full bg-fondo p-1 ring-1 ring-linea [scrollbar-width:none]" role="tablist" aria-label="Filtrar cola">
          {FILTROS.map((f) => (
            <button
              key={f}
              role="tab"
              aria-selected={filtro === f}
              onClick={() => onFiltro(f)}
              className={`min-h-10 shrink-0 rounded-full px-3.5 py-1.5 text-sm transition-colors sm:min-h-0 ${
                filtro === f ? 'bg-tinta text-white font-semibold' : 'text-niebla hover:text-tinta'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <ol className="barra-scroll -mr-2 max-h-[38rem] space-y-1 overflow-y-auto pr-2">
        {vista.length === 0 && (
          <li className="rounded-xl p-6 text-center text-niebla ring-1 ring-linea">No hay contratos con este filtro.</li>
        )}
        {vista.map((a) => {
          const clave = claveAlerta(a)
          const activa = clave === seleccion
          return (
            <li key={clave}>
              <button
                onClick={() => onSeleccionar(clave)}
                style={{ opacity: seguimiento[clave]?.estado === 'cerrado' ? 0.55 : 1 }}
                aria-current={activa}
                className={`group grid w-full grid-cols-[1.1rem_auto_minmax(0,1fr)_auto] items-center gap-2 rounded-xl px-2.5 py-2.5 sm:grid-cols-[2.2rem_auto_minmax(0,1fr)_auto] sm:gap-3 sm:px-3 text-left active:scale-[0.99] ${
                  activa ? 'bg-gris-claro ring-1 ring-[#C9D1DC]' : 'hover:bg-fondo'
                }`}
              >
                <span className="font-display text-sm text-niebla tabular-nums">{a.orden_atencion}</span>
                <Placa codigo={a.codigo_unidad} />
                <span className="min-w-0">
                  <span className="block text-sm leading-snug font-semibold sm:truncate">{a.gestion}</span>
                  <span className="hidden truncate text-xs text-niebla sm:block">{a.motivo_principal}</span>
                </span>
                <span className="flex items-center gap-2 sm:gap-3">
                  {seguimiento[clave] && seguimiento[clave].estado !== 'pendiente' ? (
                    <EtiquetaEstado estado={seguimiento[clave].estado} />
                  ) : acuerdos[clave] ? (
                    <span className="text-xs font-semibold text-taxi">Respondió</span>
                  ) : aprobados[clave] ? (
                    <span className="text-xs font-semibold text-turquesa">Aprobado</span>
                  ) : null}
                  <span className="w-12 sm:w-20">
                    <span className="block text-right font-display text-base font-semibold tabular-nums" style={{ color: COLOR_NIVEL[a.nivel_riesgo] }}>
                      {porcentaje(a.probabilidad_atraso)}
                    </span>
                    <span className="mt-1 block h-1 overflow-hidden rounded-full bg-gris-claro">
                      <span className="block h-full rounded-full" style={{ width: porcentaje(a.probabilidad_atraso).replace(' ', ''), background: COLOR_NIVEL[a.nivel_riesgo] }} />
                    </span>
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
