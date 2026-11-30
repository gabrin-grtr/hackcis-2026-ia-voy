import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { MarcaClara } from './Inicio.jsx'

export const VISTAS = [
  { id: 'radar', nombre: 'Radar' },
  { id: 'casos', nombre: 'Casos' },
  {
    id: 'lizzo',
    nombre: 'Lizzo+',
    menu: [
      { ancla: 'lizzo-niveles', titulo: 'Niveles y beneficios', detalle: 'Go, Top y Vip, con lo que suma Compa' },
      { ancla: 'lizzo-juego', titulo: 'Quién se juega el nivel', detalle: 'Conductores en los que esta cuota decide' },
      { ancla: 'lizzo-calculadora', titulo: 'Calculadora de viabilidad', detalle: 'Costo y retorno del programa' },
      { ancla: 'lizzo-ideas', titulo: 'Ideas con respaldo', detalle: 'Metas, comodines y Puntaje Compa' },
    ],
  },
  { id: 'celular', nombre: 'Celular del conductor' },
  { id: 'prevencion', nombre: 'Prevención' },
  {
    id: 'resultados',
    nombre: 'Resultados',
    menu: [
      { ancla: 'resultados-entregable', titulo: 'Entregable CSV', detalle: 'Predicciones con la plantilla oficial y descarga' },
      { ancla: 'resultados-impacto', titulo: 'Impacto en la operación', detalle: 'Cuánta mora cubre el cupo y con qué precisión' },
      { ancla: 'resultados-hallazgos', titulo: 'Hallazgos', detalle: 'Señales que anticipan la mora y lo que se descartó' },
    ],
  },
]

const SALIDA = [0.23, 1, 0.32, 1]

function Desplegable({ abierto, items, onElegir, onCerrar, extra }) {
  return (
    <AnimatePresence>
      {abierto && (
        <motion.div
          role="menu"
          initial={{ opacity: 0, scale: 0.96, y: -4 }}
          animate={{ opacity: 1, scale: 1, y: 0, transition: { duration: 0.16, ease: SALIDA } }}
          exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.1, ease: SALIDA } }}
          style={{ transformOrigin: 'top left' }}
          className={`absolute top-[calc(100%+14px)] left-0 z-50 w-80 rounded-xl bg-white p-2 text-tinta shadow-[0_24px_60px_rgba(7,15,63,.28)] ring-1 ring-black/5 ${extra ?? ''}`}
          onKeyDown={(e) => e.key === 'Escape' && onCerrar()}
        >
          {items.map((it) => (
            <button key={it.ancla ?? it.titulo} role="menuitem" onClick={() => onElegir(it)}
              className="block w-full rounded-lg px-3.5 py-2.5 text-left hover:bg-marca-suave focus-visible:bg-marca-suave">
              <span className="block text-[15px] font-bold">{it.titulo}</span>
              {it.detalle && <span className="block text-[13px] text-niebla">{it.detalle}</span>}
            </button>
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export default function BarraNav({ vista, onVista, usuario, semana, gestionados, total, enLinea, origen, onCambiarDatos, onSalir }) {
  const [menu, setMenu] = useState(null) // 'lizzo' | 'usuario' | 'movil'
  const caja = useRef(null)

  useEffect(() => {
    if (!menu) return undefined
    const fuera = (e) => { if (!caja.current?.contains(e.target)) setMenu(null) }
    const tecla = (e) => { if (e.key === 'Escape') setMenu(null) }
    document.addEventListener('pointerdown', fuera)
    document.addEventListener('keydown', tecla)
    return () => { document.removeEventListener('pointerdown', fuera); document.removeEventListener('keydown', tecla) }
  }, [menu])

  function ir(id, ancla) {
    setMenu(null)
    onVista(id, ancla)
  }

  const iniciales = (usuario === 'invitado' ? 'IN' : usuario.slice(0, 2)).toUpperCase()

  return (
    <header ref={caja} className="barra-nav sticky top-0 z-40 text-white shadow-[0_1px_0_rgba(255,255,255,.06)]">
      <div className="mx-auto flex h-[68px] max-w-7xl items-center gap-8 px-4 sm:px-6 lg:px-8">
        <button onClick={() => ir('radar')} aria-label="Ir al radar"><MarcaClara /></button>

        <nav className="hidden items-center gap-6 lg:flex" aria-label="Secciones">
          {VISTAS.map((v) => (
            <div key={v.id} className="relative">
              <button
                onClick={() => (v.menu ? setMenu((m) => (m === v.id ? null : v.id)) : ir(v.id))}
                aria-expanded={v.menu ? menu === v.id : undefined}
                aria-haspopup={v.menu ? 'menu' : undefined}
                aria-current={vista === v.id ? 'page' : undefined}
                className={`relative flex items-center gap-1.5 py-6 text-[15px] font-semibold transition-colors ${vista === v.id ? 'text-white' : 'text-white/65 hover:text-white'}`}
              >
                {v.nombre}
                {v.menu && (
                  <svg viewBox="0 0 24 24" className={`size-3.5 transition-transform duration-200 ${menu === v.id ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
                )}
                {vista === v.id && <motion.span layoutId="raya-nav" className="absolute inset-x-0 bottom-0 h-[3px] rounded-t bg-[#85C8FF]" transition={{ type: 'spring', duration: 0.35, bounce: 0.15 }} />}
              </button>
              {v.menu && (
                <Desplegable
                  abierto={menu === v.id}
                  items={[{ titulo: `Todo ${v.nombre}`, detalle: 'Ver la sección completa', ancla: null }, ...v.menu]}
                  onElegir={(it) => ir(v.id, it.ancla)}
                  onCerrar={() => setMenu(null)}
                />
              )}
            </div>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-4">
          <div className="hidden text-right text-xs text-white/70 xl:block" aria-label="Avance de la gestión">
            <b className="text-sm text-white">{gestionados}</b> de {total} gestionados
            <span className="mt-1 block h-1 w-32 overflow-hidden rounded-full bg-white/15">
              <span className="barra block h-full w-full rounded-full bg-[#85C8FF]" style={{ transform: `scaleX(${total ? gestionados / total : 0})` }} />
            </span>
          </div>
          {semana ? <span className="hidden rounded-full border border-white/20 px-3 py-1.5 text-[13px] text-white/80 sm:inline">Semana {semana}</span> : null}

          <div className="relative">
            <button onClick={() => setMenu((m) => (m === 'usuario' ? null : 'usuario'))} aria-expanded={menu === 'usuario'} aria-haspopup="menu" aria-label="Menú de usuario"
              className="relative grid size-9 place-items-center rounded-full bg-[#85C8FF] text-sm font-extrabold text-tinta">
              {iniciales}
              <span className={`absolute -right-0.5 -bottom-0.5 size-3 rounded-full ring-2 ring-[#0B1FA0] ${enLinea ? 'bg-[#3DDC97]' : 'bg-[#FFB547]'}`} title={enLinea ? 'API conectada' : 'Modo demostración'} />
            </button>
            <Desplegable
              abierto={menu === 'usuario'}
              extra="left-auto right-0 w-72"
              items={[
                { titulo: enLinea ? 'Datos conectados' : 'Modo demostración', detalle: enLinea ? origen : 'La API no está conectada' },
                ...(enLinea ? [{ titulo: 'Cambiar datos', detalle: 'Subir otra salida del Bloque 1', accion: onCambiarDatos }] : []),
                { titulo: 'Salir', detalle: 'Volver a la pantalla de inicio', accion: onSalir },
              ]}
              onElegir={(it) => { setMenu(null); it.accion?.() }}
              onCerrar={() => setMenu(null)}
            />
          </div>

          <button onClick={() => setMenu((m) => (m === 'movil' ? null : 'movil'))} aria-expanded={menu === 'movil'} aria-label="Abrir el menú" className="grid size-9 place-items-center rounded-lg ring-1 ring-white/20 lg:hidden">
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
              {menu === 'movil' ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </div>

      <AnimatePresence>
        {menu === 'movil' && (
          <motion.nav
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0, transition: { duration: 0.2, ease: SALIDA } }}
            exit={{ opacity: 0, y: -6, transition: { duration: 0.14 } }}
            className="border-t border-white/10 px-4 pb-4 lg:hidden"
            aria-label="Secciones"
          >
            {VISTAS.map((v) => (
              <div key={v.id}>
                <button onClick={() => ir(v.id)} className={`block w-full py-3 text-left text-base font-semibold ${vista === v.id ? 'text-white' : 'text-white/70'}`}>{v.nombre}</button>
                {v.menu?.map((it) => (
                  <button key={it.ancla} onClick={() => ir(v.id, it.ancla)} className="block w-full py-2 pl-4 text-left text-sm text-white/60">{it.titulo}</button>
                ))}
              </div>
            ))}
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  )
}
