import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from 'motion/react'
import { obtenerCartera, registrarSeguimiento, subirArchivo } from './api.js'
import { claveAlerta, cuadranteDe } from './componentes/comunes.jsx'
import Radar from './componentes/Radar.jsx'
import Cola from './componentes/Cola.jsx'
import Ficha from './componentes/Ficha.jsx'
import ChatCompa from './componentes/ChatCompa.jsx'
import Simulador from './componentes/Simulador.jsx'
import Mascota from './componentes/Mascota.jsx'
import Prevencion from './componentes/Prevencion.jsx'
import CelularConductor from './componentes/CelularConductor.jsx'
import PerfilVehiculo from './componentes/PerfilVehiculo.jsx'
import { ESTADOS_CASO } from './componentes/Seguimiento.jsx'

function Marca() {
  return (
    <div className="flex items-center gap-2.5">
      <svg viewBox="0 0 64 64" className="size-8" aria-hidden="true">
        <circle cx="32" cy="32" r="26" fill="none" stroke="#3DD6B5" strokeWidth="3" opacity=".45" />
        <circle cx="32" cy="32" r="13" fill="none" stroke="#3DD6B5" strokeWidth="3" opacity=".8" />
        <path d="M32 32 L50 16" stroke="#FFD23F" strokeWidth="4" strokeLinecap="round" />
        <circle cx="43" cy="22" r="4.5" fill="#FF6B6B" />
      </svg>
      <span className="font-display text-xl font-bold tracking-tight">Compa</span>
      <span className="hidden text-sm text-niebla sm:inline">para cobranzas Millennium</span>
    </div>
  )
}

function Contador({ valor }) {
  const cuenta = useMotionValue(0)
  const redondeado = useTransform(cuenta, (v) => Math.round(v))
  useEffect(() => {
    const control = animate(cuenta, valor, { duration: 1.6, ease: [0.16, 1, 0.3, 1] })
    return () => control.stop()
  }, [cuenta, valor])
  return <motion.span>{redondeado}</motion.span>
}

function ResumenSeguimiento({ alertas, seguimiento }) {
  const conteo = { pendiente: 0, contactado: 0, acuerdo: 0, sin_respuesta: 0, cerrado: 0 }
  alertas.forEach((a) => { conteo[seguimiento[claveAlerta(a)]?.estado ?? 'pendiente'] += 1 })
  const gestionados = alertas.length - conteo.pendiente
  return (
    <div className="hidden items-center gap-4 lg:flex" aria-label="Avance de la gestión de la semana">
      <div className="text-sm text-niebla">
        <b className="font-display text-tinta">{gestionados}</b> de {alertas.length} gestionados
        <span className="mt-1 block h-1.5 w-36 overflow-hidden rounded-full bg-white/10">
          <motion.span className="block h-full rounded-full bg-gradient-to-r from-turquesa to-taxi" animate={{ width: `${alertas.length ? (gestionados / alertas.length) * 100 : 0}%` }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} />
        </span>
      </div>
      <ul className="flex gap-3 text-xs">
        {['contactado', 'acuerdo', 'sin_respuesta', 'cerrado'].map((e) => (
          <li key={e} className="flex items-center gap-1.5 text-niebla">
            <span className="size-2 rounded-full" style={{ background: ESTADOS_CASO[e].color }} />
            <motion.b key={conteo[e]} initial={{ scale: 1.4 }} animate={{ scale: 1 }} className="font-display text-sm text-tinta">{conteo[e]}</motion.b>
            {ESTADOS_CASO[e].nombre.toLowerCase()}
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function App() {
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState('')
  const [seleccion, setSeleccion] = useState(null)
  const [aprobados, setAprobados] = useState({})
  const [filtro, setFiltro] = useState('Todos')
  const [chatAbierto, setChatAbierto] = useState(false)
  const [vista, setVista] = useState('panel')
  const [acuerdos, setAcuerdos] = useState({})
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

  function verEnCelular(clave) {
    setSeleccion(clave)
    setVista('celular')
    window.scrollTo({ top: 0, behavior: 'smooth' })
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

  if (!datos) {
    return (
      <>
        <div className="cielo" />
        <p className="grid min-h-screen place-items-center text-niebla">Cargando la cartera…</p>
      </>
    )
  }

  const total = datos.resumen.alertas_en_cupo
  const primero = alertas.find((a) => (seguimiento[claveAlerta(a)]?.estado ?? 'pendiente') === 'pendiente')

  return (
    <>
      <div className="cielo" />
      <div className="mx-auto max-w-7xl px-4 pb-32 sm:px-6 lg:px-8">
        <header className="flex flex-wrap items-center justify-between gap-4 py-6">
          <Marca />
          <ResumenSeguimiento alertas={alertas} seguimiento={seguimiento} />
          <div className="flex items-center gap-3 text-sm">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/6 px-3 py-1.5 text-niebla ring-1 ring-white/10">
              <span className={`size-2 rounded-full ${datos.enLinea ? 'bg-turquesa' : 'bg-ambar'}`} />
              <span className="max-w-[9rem] truncate sm:max-w-none">{datos.enLinea ? datos.origen : 'Modo demostración (API sin conectar)'}</span>
            </span>
            {datos.enLinea && (
              <button
                onClick={() => entradaArchivo.current?.click()}
                title="Sube otra salida del Bloque 1, por ejemplo la de una semana nueva"
                className="rounded-full px-4 py-1.5 font-semibold ring-1 ring-white/25 hover:bg-white/10"
              >
                Cambiar archivo de datos
              </button>
            )}
            <input ref={entradaArchivo} type="file" accept=".csv,.parquet" className="hidden" onChange={alSubir} />
          </div>
        </header>
        {error && <p role="alert" className="mb-4 rounded-2xl bg-coral/15 px-4 py-3 text-sm text-coral">{error}</p>}

        <nav className="mb-2 flex w-fit rounded-full bg-white/6 p-1 ring-1 ring-white/10" aria-label="Cambiar de vista">
          {[['panel', 'Panel de cobranzas'], ['celular', 'Celular del conductor']].map(([id, nombre]) => (
            <button
              key={id}
              onClick={() => setVista(id)}
              aria-pressed={vista === id}
              className={`relative rounded-full px-4 py-2 text-sm font-semibold transition-colors ${vista === id ? 'text-noche' : 'text-niebla hover:text-tinta'}`}
            >
              {vista === id && <motion.span layoutId="pestana" className="absolute inset-0 rounded-full bg-taxi" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
              <span className="relative">{nombre}</span>
            </button>
          ))}
        </nav>

        {vista === 'celular' ? (
          <div className="py-10">
            <CelularConductor alertas={alertas} acuerdos={acuerdos} onAcuerdo={registrarAcuerdo} seleccionInicial={seleccion} onCambiarCaso={setSeleccion} />
          </div>
        ) : (
        <>

        <section className="grid items-center gap-10 py-6 lg:grid-cols-[1fr_1.05fr] lg:py-10">
          <div>
            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="font-display text-5xl font-bold leading-[1.02] tracking-tight sm:text-6xl lg:text-[4.25rem]"
              style={{ fontVariationSettings: '"opsz" 96' }}
            >
              <span className="texto-degradado"><Contador valor={total} /> conductores</span> necesitan una llamada antes de su próxima cuota.
            </motion.h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-niebla">
              Compa cruza el GPS de cada vehículo con su historial de pagos para avisarte hasta dos semanas antes,
              explicarte por qué y decirte qué hacer con cada uno.
            </p>
            <dl className="mt-8 grid max-w-xl grid-cols-3 gap-6 border-t border-white/10 pt-6">
              <div><dt className="text-xs text-niebla">En nivel crítico</dt><dd className="font-display text-3xl font-semibold text-coral">{datos.resumen.criticas}</dd></div>
              <div><dt className="text-xs text-niebla">No pueden trabajar igual</dt><dd className="font-display text-3xl font-semibold text-ambar">{cifras.noPueden}</dd></div>
              <div><dt className="text-xs text-niebla">Venían al día</dt><dd className="font-display text-3xl font-semibold text-turquesa">{cifras.alDiaEnRiesgo}</dd></div>
            </dl>
            {primero && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.2, duration: 0.5 }}
                className="mt-8 flex items-end gap-3"
              >
                <Mascota estado="tranquilo" tamano={112} flotar className="-mb-1 shrink-0 drop-shadow-[0_12px_24px_rgba(255,210,63,.25)]" />
                <div className="vidrio mb-3 max-w-md rounded-2xl rounded-bl-sm px-4 py-3">
                  <p className="text-sm leading-relaxed">
                    Hola, soy Compa. Te sugiero empezar por <b className="font-display">{primero.codigo_unidad}</b>: {primero.motivo_principal.charAt(0).toLowerCase() + primero.motivo_principal.slice(1)}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button onClick={() => { seleccionar(claveAlerta(primero)); document.getElementById('ficha')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }} className="rounded-full bg-taxi px-3.5 py-1.5 text-sm font-semibold text-noche">
                      Ver su ficha
                    </button>
                    <button onClick={() => setChatAbierto(true)} className="rounded-full px-3.5 py-1.5 text-sm font-semibold ring-1 ring-white/25 hover:bg-white/10">
                      Conversar con Compa
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </div>
          <Radar alertas={alertas} seleccion={seleccion} seguimiento={seguimiento} onSeleccionar={(clave) => { setSeleccion(clave); setPerfilDe(clave) }} />
        </section>

        <section className="grid gap-8 py-8 lg:grid-cols-[1.05fr_1fr]">
          <Cola alertas={alertas} seleccion={seleccion} onSeleccionar={seleccionar} aprobados={aprobados} acuerdos={acuerdos} seguimiento={seguimiento} filtro={filtro} onFiltro={setFiltro} />
          <div id="ficha" className="lg:sticky lg:top-6 lg:self-start">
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

        <div className="py-12">
          <Prevencion porMedida={datos.resumen.por_medida} catalogo={datos.prevencion} total={total} />
        </div>

        <div className="py-8">
          <Simulador enLinea={datos.enLinea} cupoVigente={datos.cupo} onAplicado={recargar} />
        </div>

        </>
        )}

        <footer className="pt-6 text-xs leading-relaxed text-niebla">
          Compa recomienda; las personas deciden. Ninguna medida contractual se aplica sin revisión humana y la web no muestra
          ubicaciones ni rutas de los conductores. Hack[CIS] UNI 2026, track Millennium.
        </footer>
      </div>

      <motion.button
        onClick={() => setChatAbierto((v) => !v)}
        whileTap={{ scale: 0.96 }}
        className="fixed right-4 bottom-6 z-50 flex items-center gap-3 rounded-full bg-taxi py-2 pr-5 pl-2 font-semibold text-noche shadow-[0_12px_40px_-10px_rgba(255,210,63,.8)] sm:right-6"
        aria-expanded={chatAbierto}
      >
        <span className="grid size-10 place-items-center rounded-full bg-noche"><Mascota estado={chatAbierto ? 'feliz' : 'tranquilo'} tamano={34} /></span>
        {chatAbierto ? 'Cerrar a Compa' : 'Pregúntale a Compa'}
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
      <ChatCompa abierto={chatAbierto} onCerrar={() => setChatAbierto(false)} enLinea={datos.enLinea} />
    </>
  )
}
