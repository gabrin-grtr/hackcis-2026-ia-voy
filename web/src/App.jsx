import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from 'motion/react'
import { obtenerCartera, registrarSeguimiento, subirArchivo } from './api.js'
import { claveAlerta, cuadranteDe } from './componentes/comunes.jsx'
import Radar from './componentes/Radar.jsx'
import Cola from './componentes/Cola.jsx'
import Ficha from './componentes/Ficha.jsx'
import ChatCompa from './componentes/ChatCompa.jsx'
import Mascota from './componentes/Mascota.jsx'
import Prevencion from './componentes/Prevencion.jsx'
import Puntualidad from './componentes/Puntualidad.jsx'
import CelularConductor from './componentes/CelularConductor.jsx'
import PerfilVehiculo from './componentes/PerfilVehiculo.jsx'
import Inicio from './componentes/Inicio.jsx'
import PortadaCompa from './componentes/PortadaCompa.jsx'
import BarraNav, { VISTAS } from './componentes/BarraNav.jsx'
import { CiudadFondo } from './componentes/goride/goride.tsx'
import { TEMA } from './componentes/goride/tema.js'
import Resultados from './componentes/Resultados.jsx'
import { InteractiveHoverButton } from '@/components/ui/interactive-hover-button'

function Contador({ valor }) {
  const cuenta = useMotionValue(0)
  const redondeado = useTransform(cuenta, (v) => Math.round(v))
  useEffect(() => {
    const control = animate(cuenta, valor, { duration: 1.6, ease: [0.16, 1, 0.3, 1] })
    return () => control.stop()
  }, [cuenta, valor])
  return <motion.span>{redondeado}</motion.span>
}

// La sesión es solo de la demostración: se guarda en esta pestaña para no pedir login en cada recarga.
function leerSesion() {
  try { return window.sessionStorage.getItem('compa_sesion') } catch { return null }
}
function guardarSesion(valor) {
  try {
    if (valor) window.sessionStorage.setItem('compa_sesion', valor)
    else window.sessionStorage.removeItem('compa_sesion')
  } catch { /* sin almacenamiento: la sesión dura lo que la página */ }
}

export default function App() {
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState('')
  const [seleccion, setSeleccion] = useState(null)
  const [aprobados, setAprobados] = useState({})
  const [filtro, setFiltro] = useState('Todos')
  const [chatAbierto, setChatAbierto] = useState(false)
  const [encimaCompa, setEncimaCompa] = useState(false)
  const [usuario, setUsuario] = useState(leerSesion)
  const [ancla, setAncla] = useState(() => window.location.hash)

  // Rutas por ancla, para que el botón atrás del navegador funcione:
  //   (sin ancla) o #inicio  → portada
  //   #entrar / #demo        → login (o, con sesión, directo al panel)
  //   #vista-<sección>       → enlace de la portada a una sección del panel
  //   #panel/<sección>       → el intranet; cada cambio de sección queda en el historial
  useEffect(() => {
    const alCambiar = () => setAncla(window.location.hash)
    window.addEventListener('hashchange', alCambiar)
    window.addEventListener('popstate', alCambiar)
    return () => { window.removeEventListener('hashchange', alCambiar); window.removeEventListener('popstate', alCambiar) }
  }, [])

  const SECCIONES = VISTAS.map((v) => v.id)
  const enPanel = ancla.startsWith('#panel/')
  const vista = enPanel && SECCIONES.includes(ancla.slice(7)) ? ancla.slice(7) : 'radar'

  function navegar(hash, { reemplazar = false } = {}) {
    const url = window.location.pathname + window.location.search + hash
    if (reemplazar) history.replaceState(null, '', url)
    else history.pushState(null, '', url)
    setAncla(hash)
  }

  function irAPortada() {
    setChatAbierto(false)
    navegar('')
    window.scrollTo({ top: 0 })
  }

  // Con sesión abierta, los enlaces de la portada al login o a una sección van directo al panel,
  // reemplazando la entrada para que atrás siga llevando a la portada.
  useEffect(() => {
    if (!usuario) return
    if (ancla === '#entrar' || ancla === '#demo') navegar('#panel/radar', { reemplazar: true })
    else if (ancla.startsWith('#vista-')) navegar(`#panel/${SECCIONES.includes(ancla.slice(7)) ? ancla.slice(7) : 'radar'}`, { reemplazar: true })
    else if (enPanel && !SECCIONES.includes(ancla.slice(7))) navegar('#panel/radar', { reemplazar: true })
  }, [usuario, ancla]) // eslint-disable-line react-hooks/exhaustive-deps

  // Al cambiar de sección (también con atrás y adelante), la página vuelve arriba.
  useEffect(() => { if (enPanel) window.scrollTo({ top: 0 }) }, [vista, enPanel])
  const [acuerdos, setAcuerdos] = useState({})
  const [guiaMvp, setGuiaMvp] = useState(null)
  const [seguimiento, setSeguimiento] = useState({})
  const [perfilDe, setPerfilDe] = useState(null)

  function cambiarSeguimiento(clave, estado, nota = '') {
    setSeguimiento((actual) => {
      const caso = actual[clave] ?? { estado: 'pendiente', eventos: [] }
      return { ...actual, [clave]: { estado, eventos: [...caso.eventos, { estado, nota, fecha: new Date().toISOString() }] } }
    })
    registrarSeguimiento({ clave, estado, nota }, datos?.enLinea).then((casos) => casos && setSeguimiento(casos)).catch(() => {})
  }

  function registrarAcuerdo(clave, texto) {
    setAcuerdos((a) => {
      const nuevo = { ...a }
      if (texto) nuevo[clave] = texto
      else delete nuevo[clave]
      return nuevo
    })
    if (texto) cambiarSeguimiento(clave, 'acuerdo', `Respuesta del conductor: ${texto}`)
  }

  function irA(id, ancla, conservarGuia = false) {
    if (!conservarGuia) setGuiaMvp(null)
    if (id !== vista || !enPanel) navegar(`#panel/${id}`)
    if (ancla) {
      // Se repite cuando la vista terminó de cargar sus datos, porque eso puede mover la página.
      const ir = (suave) => document.getElementById(ancla)?.scrollIntoView({ behavior: suave ? 'smooth' : 'auto', block: 'start' })
      setTimeout(() => ir(true), 60)
      setTimeout(() => ir(false), 700)
    }
    else window.scrollTo({ top: 0 })
  }

  function abrirDesdeHallazgo(mvp) {
    setGuiaMvp(mvp)
    irA(mvp.vista, mvp.ancla, true)
  }

  function verEnCelular(clave) {
    setSeleccion(clave)
    irA('celular')
  }

  function abrirCaso(clave) {
    setSeleccion(clave)
    irA('casos')
  }
  const entradaArchivo = useRef(null)

  const recargar = useCallback(async () => {
    const d = await obtenerCartera()
    setDatos(d)
    setSeguimiento(d.seguimiento ?? {})
    setSeleccion((s) => s ?? (d.alertas[0] ? claveAlerta(d.alertas[0]) : null))
  }, [])

  useEffect(() => { recargar() }, [recargar])

  const alertas = useMemo(() => datos?.alertas ?? [], [datos])
  const alerta = alertas.find((a) => claveAlerta(a) === seleccion)
  const alertaPorCliente = useMemo(() => {
    const mapa = new Map()
    alertas.forEach((a) => {
      if (a.codigo_cliente && !mapa.has(a.codigo_cliente)) mapa.set(a.codigo_cliente, claveAlerta(a))
    })
    return mapa
  }, [alertas])

  const cifras = useMemo(() => {
    const alDiaEnRiesgo = alertas.filter((a) => String(a.carril_cliente).toLowerCase().startsWith('al d')).length
    const noPueden = alertas.filter((a) => ['costando', 'crisis'].includes(cuadranteDe(a))).length
    return { alDiaEnRiesgo, noPueden }
  }, [alertas])

  async function alSubir(e) {
    const archivo = e.target.files?.[0]
    if (!archivo) return
    setError('')
    try {
      const d = await subirArchivo(archivo)
      setDatos(d)
      setSeleccion(d.alertas[0] ? claveAlerta(d.alertas[0]) : null)
    } catch (err) {
      setError(datos?.enLinea ? err.message : 'Para cargar datos reales, enciende la API: uvicorn src.api.servidor:app --port 8010')
    } finally {
      e.target.value = ''
    }
  }

  function seleccionar(clave) {
    setSeleccion(clave)
    if (window.innerWidth < 1024) document.getElementById('ficha')?.scrollIntoView({ behavior: 'smooth' })
  }

  if (!usuario) {
    const pedido = ancla.startsWith('#vista-') ? ancla.slice(7) : ancla.startsWith('#panel/') ? ancla.slice(7) : 'radar'
    const destino = SECCIONES.includes(pedido) ? pedido : 'radar'
    if (ancla === '#entrar' || ancla === '#demo' || ancla.startsWith('#vista-') || enPanel) {
      return (
        <Inicio
          automatico={ancla !== '#entrar'}
          resumen={datos ? { semana: datos.alertas[0]?.semana_iso, alertas: datos.resumen.alertas_en_cupo } : null}
          // El login se reemplaza por el panel: desde el panel, atrás vuelve a la portada.
          onEntrar={(quien) => { guardarSesion(quien); setUsuario(quien); navegar(`#panel/${destino}`, { reemplazar: true }); window.scrollTo({ top: 0 }) }}
        />
      )
    }
    return <PortadaCompa />
  }

  // Con sesión, la portada sigue disponible: el logo y el botón atrás llevan a ella.
  if (!enPanel && !ancla.startsWith('#vista-') && ancla !== '#entrar' && ancla !== '#demo') return <PortadaCompa />

  if (!datos) {
    return (
      <>
        <CiudadFondo theme={TEMA} />
        <div className="lavado-mapa pointer-events-none fixed inset-0 -z-10" />
        <div className="sticky top-3 px-3 sm:px-4"><div className="barra-nav mx-auto h-[62px] max-w-7xl rounded-2xl" /></div>
        <main className="mx-auto mt-6 max-w-7xl px-4 sm:px-6 lg:px-8" aria-busy="true" aria-label="Cargando la cartera">
          <div className="grid gap-10 rounded-3xl bg-white/85 px-6 py-10 backdrop-blur-sm lg:grid-cols-[1fr_1.05fr] lg:px-12">
            <div className="space-y-4">
              <span className="esqueleto block h-6 w-64 rounded-full" />
              <span className="esqueleto block h-12 w-full rounded" />
              <span className="esqueleto block h-12 w-4/5 rounded" />
              <span className="esqueleto block h-5 w-3/4 rounded" />
              <div className="flex gap-6 pt-4">{[0, 1, 2].map((i) => <span key={i} className="esqueleto h-14 w-24 rounded" />)}</div>
            </div>
            <div className="banda grid aspect-square place-items-center rounded-2xl">
              <p className="text-sm text-white/80">Cargando la cartera de la semana…</p>
            </div>
          </div>
        </main>
      </>
    )
  }

  const total = datos.resumen.alertas_en_cupo
  const primero = alertas.find((a) => (seguimiento[claveAlerta(a)]?.estado ?? 'pendiente') === 'pendiente')

  const gestionados = alertas.filter((a) => (seguimiento[claveAlerta(a)]?.estado ?? 'pendiente') !== 'pendiente').length
  const encabezado = (titulo, texto) => (
    <div className="mb-8 max-w-3xl">
      <h1 className="font-display text-4xl font-semibold leading-[1.05] tracking-[-0.04em] text-tinta sm:text-5xl">{titulo}</h1>
      {texto && <p className="mt-2 text-lg text-niebla">{texto}</p>}
    </div>
  )

  return (
    <>
      <CiudadFondo theme={TEMA} />
      <div className="lavado-mapa pointer-events-none fixed inset-0 -z-10" />
      <BarraNav
        vista={vista}
        onVista={irA}
        usuario={usuario}
        semana={alertas[0]?.semana_iso}
        gestionados={gestionados}
        total={alertas.length}
        enLinea={datos.enLinea}
        origen={datos.origen}
        onCambiarDatos={() => entradaArchivo.current?.click()}
        onPortada={irAPortada}
        onSalir={() => { guardarSesion(null); setUsuario(null); irAPortada() }}
      />
      <input ref={entradaArchivo} type="file" accept=".csv,.parquet" className="hidden" onChange={alSubir} />
      <div className={vista === 'resultados' || vista === 'prevencion' ? 'w-full pt-4 pb-24' : 'mx-auto max-w-7xl px-4 pt-8 pb-32 sm:px-6 lg:px-8'}>
        {error && <p role="alert" className={vista === 'resultados' || vista === 'prevencion' ? 'mx-auto mb-4 max-w-7xl rounded-lg bg-coral/10 px-4 py-3 text-sm text-coral sm:px-6 lg:px-8' : 'mb-4 rounded-lg bg-coral/10 px-4 py-3 text-sm text-coral'}>{error}</p>}
        {guiaMvp && vista === guiaMvp.vista && (
          <aside className={`${vista === 'resultados' || vista === 'prevencion' ? 'mx-auto max-w-7xl ' : ''}mb-6 flex items-start justify-between gap-4 rounded-2xl border border-[#2F5BD3]/25 bg-[#F4F7FF] px-5 py-3.5 text-sm shadow-sm`}>
            <div className="flex items-start gap-3">
              <span className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-marca text-xs font-bold text-white">?</span>
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-[#2F5BD3]">Cómo encontrarlo en esta vista</p>
                <p className="mt-0.5 font-medium text-tinta">{guiaMvp.guia}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setGuiaMvp(null)}
              aria-label="Cerrar ayuda visual"
              className="shrink-0 cursor-pointer rounded-full px-2 py-0.5 text-xs font-bold text-niebla transition-colors hover:bg-tinta/10 hover:text-tinta"
            >
              ×
            </button>
          </aside>
        )}

        <motion.main key={vista} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.18, ease: 'easeOut' }}>
        {vista === 'radar' && (
          <>
        <section className="grid items-center gap-10 rounded-3xl border border-white/70 bg-white/80 px-6 py-10 shadow-[0_24px_60px_-40px_rgba(7,15,63,.45)] backdrop-blur-md lg:grid-cols-[1fr_1.05fr] lg:px-12 lg:py-12">
          <div>
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-tinta/10 bg-white py-1 pr-3 pl-1 text-sm text-tinta">
              <span className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-tinta px-2 py-0.5 text-[11px] font-semibold tracking-wide text-white"><span className="size-1.5 rounded-full bg-acento" />Semana {alertas[0]?.semana_iso ?? ''}</span>Cupo del {Math.round((datos.cupo?.fraccion_prioritaria ?? 0.2) * 100)} % de la cartera</p>
            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
              className="font-display text-4xl font-semibold leading-[1.02] tracking-[-0.045em] text-tinta sm:text-5xl lg:text-[3.6rem]"
            >
              <span className="resalte"><Contador valor={total} /> conductores</span> necesitan una llamada antes de su próxima cuota.
            </motion.h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-tinta/80">
              Compa cruza el GPS de cada vehículo con su historial de pagos para avisarte hasta dos semanas antes,
              explicarte por qué y decirte qué hacer con cada uno.
            </p>
            <dl className="mt-8 grid max-w-xl grid-cols-3 gap-6 border-t border-linea pt-6">
              <div><dt className="text-xs text-niebla">En nivel crítico</dt><dd className="font-display text-4xl font-semibold text-coral">{datos.resumen.criticas}</dd></div>
              <div><dt className="text-xs text-niebla">No pueden trabajar igual</dt><dd className="font-display text-4xl font-semibold text-ambar">{cifras.noPueden}</dd></div>
              <div><dt className="text-xs text-niebla">Venían al día</dt><dd className="font-display text-4xl font-semibold text-turquesa">{cifras.alDiaEnRiesgo}</dd></div>
            </dl>
            {primero && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.35, duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
                className="mt-8 flex items-end gap-3"
              >
                <Mascota estado="idea" tamano={72} className="hidden sm:block" />
                <div className="max-w-md rounded-xl bg-fondo px-4 py-3 sm:mb-3 sm:rounded-bl-sm">
                  <p className="text-sm leading-relaxed">
                    <Mascota estado="idea" tamano={40} className="float-left mr-3 mb-1 sm:hidden" />
                    Hola, soy Compa. Te sugiero empezar por <b>{primero.codigo_unidad}</b>: {primero.motivo_principal.charAt(0).toLowerCase() + primero.motivo_principal.slice(1)}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <InteractiveHoverButton onClick={() => abrirCaso(claveAlerta(primero))} className="w-auto px-5 py-2 text-sm font-bold">
                      Ver su ficha
                    </InteractiveHoverButton>
                    <InteractiveHoverButton onClick={() => setChatAbierto(true)} className="w-auto px-5 py-2 text-sm font-bold">
                      Conversar con Compa
                    </InteractiveHoverButton>
                  </div>
                </div>
              </motion.div>
            )}
          </div>
          <div className="banda rounded-3xl p-5 text-white shadow-[0_30px_60px_-30px_rgba(7,15,63,.6)] sm:p-6">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="flex items-center gap-2 font-display text-2xl font-semibold"><span className="size-2 rounded-full bg-acento" />Radar de la semana</h2>
              <p className="text-xs text-white/70">Al centro, el mayor riesgo. Toca un punto para ver su perfil.</p>
            </div>
            <Radar alertas={alertas} seleccion={seleccion} seguimiento={seguimiento} onSeleccionar={(clave) => { setSeleccion(clave); setPerfilDe(clave) }} />
            <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t border-white/15 pt-4 text-xs text-white/80">
              <li className="flex items-center gap-1.5"><span className="size-3 rounded-full bg-[#FF6B5E] ring-[1.5px] ring-white" />Crítico</li>
              <li className="flex items-center gap-1.5"><span className="size-3 rounded-full bg-[#FFB547] ring-[1.5px] ring-white" />Alto</li>
              <li className="flex items-center gap-1.5"><span className="size-3 rounded-full bg-[#3DDC97] ring-[1.5px] ring-white" />Preventivo</li>
              <li className="flex items-center gap-1.5"><span className="size-3 rounded-full ring-[2.5px] ring-[#3DDC97]" />Venía al día</li>
              <li className="flex items-center gap-1.5"><span className="size-3 rounded-full border-[1.8px] border-dashed border-[#85C8FF]" />Contactado</li>
              <li className="flex items-center gap-1.5"><span className="size-3 rounded-full bg-[#7D88AD]" />Cerrado</li>
            </ul>
          </div>
        </section>

            <section className="mt-8 flex flex-col gap-5 rounded-3xl border border-white/70 bg-white/85 px-6 py-6 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between lg:px-12">
              <p className="text-lg text-tinta">
                <b>{alertas.length - gestionados}</b> casos por gestionar esta semana{primero ? <>. El primero en la cola es <b>{primero.codigo_unidad}</b>.</> : '.'}
              </p>
              <div className="flex flex-wrap gap-3">
                <InteractiveHoverButton onClick={() => (primero ? abrirCaso(claveAlerta(primero)) : irA('casos'))} className="w-auto px-6 py-2.5 text-sm font-bold">Ir a los casos</InteractiveHoverButton>
                <InteractiveHoverButton onClick={() => irA('prevencion')} className="w-auto px-6 py-2.5 text-sm font-bold">Ver la prevención</InteractiveHoverButton>
              </div>
            </section>
          </>
        )}

        {vista === 'casos' && (
          <>
            {encabezado('Casos de la semana', 'Elige un conductor para ver por qué está en alerta, qué hacer y registrar el seguimiento.')}
        <section className="grid grid-cols-[minmax(0,1fr)] gap-8 pb-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
          <Cola alertas={alertas} seleccion={seleccion} onSeleccionar={seleccionar} aprobados={aprobados} acuerdos={acuerdos} seguimiento={seguimiento} filtro={filtro} onFiltro={setFiltro} />
          <div id="ficha" className="lg:sticky lg:top-[92px] lg:self-start">
            <Ficha
              alerta={alerta}
              aprobado={alerta ? aprobados[claveAlerta(alerta)] : undefined}
              onAprobar={(texto) => {
                setAprobados((a) => ({ ...a, [claveAlerta(alerta)]: texto }))
                cambiarSeguimiento(claveAlerta(alerta), 'contactado', 'Mensaje de WhatsApp aprobado y enviado')
              }}
              caso={alerta ? seguimiento[claveAlerta(alerta)] : undefined}
              onCambiarSeguimiento={(estado, nota) => cambiarSeguimiento(claveAlerta(alerta), estado, nota)}
              onVerPerfil={() => setPerfilDe(claveAlerta(alerta))}
              acuerdo={alerta ? acuerdos[claveAlerta(alerta)] : undefined}
              onVerCelular={() => verEnCelular(claveAlerta(alerta))}
            />
          </div>
        </section>

          </>
        )}

        {vista === 'lizzo' && <Puntualidad alertas={alertas} />}

        {vista === 'resultados' && <Resultados onProbarEnMvp={abrirDesdeHallazgo} />}

        {vista === 'celular' && (
          <CelularConductor alertas={alertas} acuerdos={acuerdos} onAcuerdo={registrarAcuerdo} seleccionInicial={seleccion} onCambiarCaso={setSeleccion} />
        )}

        {vista === 'prevencion' && (
          <>
            <Prevencion
              onAbrirCaso={(codigoCliente) => {
                const clave = alertaPorCliente.get(codigoCliente)
                if (clave) abrirCaso(clave)
                else irA('casos')
              }}
              onVerCelular={(codigoCliente) => {
                const clave = alertaPorCliente.get(codigoCliente)
                if (clave) verEnCelular(clave)
                else irA('celular')
              }}
            />
          </>
        )}
        </motion.main>

        <footer className={`${vista === 'resultados' || vista === 'prevencion' ? 'mx-auto max-w-7xl px-6 sm:px-8' : 'px-6'} mt-10 grid gap-8 rounded-3xl border border-white/70 bg-white/85 backdrop-blur-md py-10 text-sm sm:grid-cols-3 lg:px-12`}>
          <div>
            <p className="font-display text-lg font-semibold">Compa</p>
            <p className="mt-2 leading-relaxed text-niebla">El aliado inteligente de Lizzo para nuestros taxistas y asesores. Une IA y telemetría vehicular para acompañar cada jornada.</p>
          </div>
          <div>
            <p className="font-display text-lg font-semibold">Solución</p>
            <p className="mt-2 leading-relaxed text-niebla">Analítica predictiva que interpreta las señales de la ruta antes del atraso, activando acuerdos preventivos y asistencia automatizada para tender la mano a tiempo.</p>
          </div>
          <div>
            <p className="font-display text-lg font-semibold">Impacto</p>
            <p className="mt-2 leading-relaxed text-niebla">Mayor precisión al acordar, menos desgaste operativo al cobrar y más cuotas al día con total tranquilidad para el conductor y la cartera.</p>
          </div>
        </footer>
      </div>

      <motion.button
        onClick={() => setChatAbierto((v) => !v)}
        onMouseEnter={() => setEncimaCompa(true)}
        onMouseLeave={() => setEncimaCompa(false)}
        className="fixed right-4 bottom-4 z-50 flex size-16 flex-col items-center justify-center gap-1 rounded-full border border-tinta/5 bg-white text-xs font-semibold text-tinta shadow-[0_12px_30px_-10px_rgba(7,15,63,.35)] sm:right-6 sm:bottom-6 sm:size-auto sm:w-24 sm:rounded-2xl sm:py-3"
        aria-expanded={chatAbierto}
        aria-label={chatAbierto ? 'Cerrar el chat con Compa' : 'Pregúntale a Compa'}
      >
        <Mascota estado={chatAbierto ? 'feliz' : encimaCompa ? 'emocionado' : 'tranquilo'} tamano={40} vivo={!chatAbierto} />
        <span className="hidden sm:block">{chatAbierto ? 'Cerrar' : 'Pregúntale'}</span>
      </motion.button>
      <AnimatePresence>
        {perfilDe && alertas.find((a) => claveAlerta(a) === perfilDe) && (
          <PerfilVehiculo
            key={perfilDe}
            alerta={alertas.find((a) => claveAlerta(a) === perfilDe)}
            enLinea={datos.enLinea}
            caso={seguimiento[perfilDe]}
            onCambiarSeguimiento={(estado, nota) => cambiarSeguimiento(perfilDe, estado, nota)}
            onCerrar={() => setPerfilDe(null)}
          />
        )}
      </AnimatePresence>
      <ChatCompa abierto={chatAbierto} onCerrar={() => setChatAbierto(false)} enLinea={datos.enLinea} modo={datos.modo_agente} iaBloqueada={datos.ia_bloqueada_por_datos_reales} />
    </>
  )
}
