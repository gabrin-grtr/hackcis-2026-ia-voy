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
import Puntualidad from './componentes/Puntualidad.jsx'
import CelularConductor from './componentes/CelularConductor.jsx'
import PerfilVehiculo from './componentes/PerfilVehiculo.jsx'
import { ESTADOS_CASO } from './componentes/Seguimiento.jsx'

function Marca() {
  return (
    <div className="flex items-center gap-2.5">
      <svg viewBox="0 0 64 64" className="size-8" aria-hidden="true">
        <circle cx="32" cy="32" r="26" fill="none" stroke="#0B1FA0" strokeWidth="3" opacity=".3" />
        <circle cx="32" cy="32" r="13" fill="none" stroke="#0B1FA0" strokeWidth="3" opacity=".7" />
        <path d="M32 32 L50 16" stroke="#070F3F" strokeWidth="4" strokeLinecap="round" />
        <circle cx="43" cy="22" r="4.5" fill="#B42318" />
      </svg>
      <span className="font-display text-2xl font-extrabold text-marca">Compa</span>
      <span className="hidden text-sm text-niebla 2xl:inline">para cobranzas Millennium</span>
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
        <b className="text-tinta">{gestionados}</b> de {alertas.length} gestionados
        <span className="mt-1 block h-1.5 w-36 overflow-hidden rounded-full bg-gris-claro">
          <motion.span className="block h-full rounded-full bg-marca" animate={{ width: `${alertas.length ? (gestionados / alertas.length) * 100 : 0}%` }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} />
        </span>
      </div>
      <ul className="hidden gap-3 text-xs 2xl:flex">
        {['contactado', 'acuerdo', 'sin_respuesta', 'cerrado'].map((e) => (
          <li key={e} className="flex items-center gap-1.5 text-niebla">
            <span className="size-2 rounded-full" style={{ background: ESTADOS_CASO[e].color }} />
            <motion.b key={conteo[e]} initial={{ scale: 1.2 }} animate={{ scale: 1 }} transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }} className="text-sm text-tinta">{conteo[e]}</motion.b>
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
        <p className="grid min-h-screen place-items-center text-niebla">Cargando la cartera…</p>
      </>
    )
  }

  const total = datos.resumen.alertas_en_cupo
  const primero = alertas.find((a) => (seguimiento[claveAlerta(a)]?.estado ?? 'pendiente') === 'pendiente')

  return (
    <>
      <div className="mx-auto max-w-7xl px-4 pb-32 sm:px-6 lg:px-8">
        <div className="franja -mx-4 overflow-hidden text-white sm:-mx-6 lg:mx-0 lg:mt-3 lg:rounded-t-2xl">
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 px-6 py-3.5">
            <p className="font-display text-lg font-bold sm:text-xl">{total} conductores en alerta esta semana</p>
            <p className="text-sm text-white/85">{datos.resumen.criticas} en nivel crítico. Quedan {alertas.length - Object.values(seguimiento).filter((c) => c.estado !== 'pendiente').length} por gestionar.</p>
            {primero && vista === 'panel' && (
              <button
                onClick={() => { seleccionar(claveAlerta(primero)); document.getElementById('ficha')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }}
                className="rounded bg-white px-4 py-2 text-sm font-bold text-marca hover:bg-marca-suave"
              >
                Empezar por {primero.codigo_unidad}
              </button>
            )}
          </div>
        </div>
        <header className="sticky top-0 z-30 -mx-4 mb-6 flex flex-wrap items-center gap-x-8 gap-y-3 bg-white px-4 py-4 shadow-[0_1px_0_#DFE4EA] sm:-mx-6 sm:px-6 lg:mx-0 lg:rounded-b-2xl lg:px-8">
          <Marca />
          <nav className="flex gap-6" aria-label="Cambiar de vista">
            {[['panel', 'Panel de cobranzas'], ['celular', 'Celular del conductor']].map(([id, nombre]) => (
              <button
                key={id}
                onClick={() => setVista(id)}
                aria-pressed={vista === id}
                className={`relative py-1.5 text-[15px] font-semibold transition-colors ${vista === id ? 'text-tinta' : 'text-marca hover:text-tinta'}`}
              >
                {nombre}
                {vista === id && <motion.span layoutId="pestana" className="absolute inset-x-0 -bottom-0.5 h-0.5 bg-tinta" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
              </button>
            ))}
          </nav>
          <div className="ml-auto flex flex-wrap items-center gap-x-6 gap-y-2">
            <ResumenSeguimiento alertas={alertas} seguimiento={seguimiento} />
            <span className="inline-flex items-center gap-2 text-sm text-niebla" title={datos.enLinea ? 'Datos servidos por la API' : 'La API no está conectada'}>
              <span className={`size-2 rounded-full ${datos.enLinea ? 'bg-turquesa' : 'bg-ambar'}`} />
              <span className="hidden max-w-[12rem] truncate xl:inline">{datos.enLinea ? datos.origen : 'Modo demostración (API sin conectar)'}</span>
            </span>
            {datos.enLinea && (
              <button
                onClick={() => entradaArchivo.current?.click()}
                title="Sube otra salida del Bloque 1, por ejemplo la de una semana nueva"
                className="rounded bg-marca px-5 py-2.5 text-sm font-bold text-white hover:bg-tinta"
              >
                Cambiar datos
              </button>
            )}
            <input ref={entradaArchivo} type="file" accept=".csv,.parquet" className="hidden" onChange={alSubir} />
          </div>
        </header>
        {error && <p role="alert" className="mb-4 rounded-lg bg-coral/10 px-4 py-3 text-sm text-coral">{error}</p>}

        {vista === 'celular' ? (
          <div className="py-10">
            <CelularConductor alertas={alertas} acuerdos={acuerdos} onAcuerdo={registrarAcuerdo} seleccionInicial={seleccion} onCambiarCaso={setSeleccion} />
          </div>
        ) : (
        <>

        <section className="grid items-center gap-10 rounded-2xl bg-white px-6 py-10 lg:grid-cols-[1fr_1.05fr] lg:px-12 lg:py-12">
          <div>
            <p className="mb-5 inline-block rounded-full bg-fondo px-3 py-1 text-sm italic text-tinta">Corte de la semana {alertas[0]?.semana_iso ?? ''}, cupo del {Math.round((datos.cupo?.fraccion_prioritaria ?? 0.2) * 100)} % de la cartera</p>
            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
              className="font-display text-4xl font-extrabold leading-[1.08] text-tinta sm:text-5xl lg:text-[3.4rem]"
            >
              <span className=""><Contador valor={total} /> conductores</span> necesitan una llamada antes de su próxima cuota.
            </motion.h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-tinta/80">
              Compa cruza el GPS de cada vehículo con su historial de pagos para avisarte hasta dos semanas antes,
              explicarte por qué y decirte qué hacer con cada uno.
            </p>
            <dl className="mt-8 grid max-w-xl grid-cols-3 gap-6 border-t border-linea pt-6">
              <div><dt className="text-xs text-niebla">En nivel crítico</dt><dd className="font-display text-4xl font-bold text-coral">{datos.resumen.criticas}</dd></div>
              <div><dt className="text-xs text-niebla">No pueden trabajar igual</dt><dd className="font-display text-4xl font-bold text-ambar">{cifras.noPueden}</dd></div>
              <div><dt className="text-xs text-niebla">Venían al día</dt><dd className="font-display text-4xl font-bold text-turquesa">{cifras.alDiaEnRiesgo}</dd></div>
            </dl>
            {primero && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.35, duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
                className="mt-8 flex items-end gap-3"
              >
                <Mascota estado="tranquilo" tamano={72} className="shrink-0" />
                <div className="mb-3 max-w-md rounded-xl rounded-bl-sm bg-fondo px-4 py-3">
                  <p className="text-sm leading-relaxed">
                    Hola, soy Compa. Te sugiero empezar por <b className="font-display">{primero.codigo_unidad}</b>: {primero.motivo_principal.charAt(0).toLowerCase() + primero.motivo_principal.slice(1)}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button onClick={() => { seleccionar(claveAlerta(primero)); document.getElementById('ficha')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }} className="rounded bg-marca px-4 py-2 text-sm font-bold text-white hover:bg-tinta">
                      Ver su ficha
                    </button>
                    <button onClick={() => setChatAbierto(true)} className="rounded px-4 py-2 text-sm font-bold text-tinta ring-1 ring-tinta hover:bg-fondo">
                      Conversar con Compa
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </div>
          <div className="banda rounded-2xl p-5 text-white sm:p-6">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-2xl font-bold">Radar de la semana</h2>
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

        <section className="grid gap-8 pt-14 pb-8 lg:grid-cols-[1.05fr_1fr]">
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

        <section className="banda mt-10 flex flex-col gap-6 rounded-2xl px-6 py-9 text-white sm:flex-row sm:items-center sm:px-12">
          <span className="grid size-24 shrink-0 place-items-center rounded-full bg-white/10"><Mascota estado="feliz" tamano={76} /></span>
          <div>
            <h2 className="font-display text-3xl font-bold leading-tight">Prevenir sale más barato que cobrar</h2>
            <p className="mt-2 max-w-2xl text-white/85">
              {cifras.alDiaEnRiesgo} de los conductores en alerta venían pagando a tiempo. Compa propone una medida para cada uno antes de que lleguen a la mora.
            </p>
            <button onClick={() => document.getElementById('titulo-prevencion')?.scrollIntoView({ behavior: 'smooth', block: 'start' })} className="mt-5 rounded bg-celeste px-6 py-3 text-sm font-bold text-tinta hover:bg-white">
              Ver las medidas preventivas
            </button>
          </div>
        </section>

        <div className="py-12">
          <Prevencion porMedida={datos.resumen.por_medida} catalogo={datos.prevencion} total={total} />
        </div>

        <div className="py-12">
          <Puntualidad alertas={alertas} />
        </div>

        <div className="py-8">
          <Simulador enLinea={datos.enLinea} cupoVigente={datos.cupo} onAplicado={recargar} />
        </div>

        </>
        )}

        <footer className="mt-10 grid gap-8 rounded-2xl bg-white px-6 py-10 text-sm sm:grid-cols-3 lg:px-12">
          <div>
            <p className="font-display text-lg font-bold">Compa</p>
            <p className="mt-2 leading-relaxed text-niebla">Radar preventivo de cobranzas para el leasing de motos y taxis de Millennium. Hack[CIS] UNI 2026.</p>
          </div>
          <div>
            <p className="font-display text-lg font-bold">Cómo decide</p>
            <p className="mt-2 leading-relaxed text-niebla">El modelo estima el riesgo de cada cuota; las reglas de cobranza definen la acción, el canal y el responsable.</p>
          </div>
          <div>
            <p className="font-display text-lg font-bold">Privacidad</p>
            <p className="mt-2 leading-relaxed text-niebla">Compa recomienda; las personas deciden. Ninguna medida contractual se aplica sin revisión humana y la web no muestra ubicaciones ni rutas.</p>
          </div>
        </footer>
      </div>

      <motion.button
        onClick={() => setChatAbierto((v) => !v)}
        className="fixed right-4 bottom-6 z-50 flex w-24 flex-col items-center gap-1 rounded-2xl bg-white py-3 text-xs font-bold text-marca shadow-[0_6px_24px_rgba(7,15,63,.14)] sm:right-6"
        aria-expanded={chatAbierto}
      >
        <Mascota estado={chatAbierto ? 'feliz' : 'tranquilo'} tamano={38} />
        {chatAbierto ? 'Cerrar' : 'Pregúntale'}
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
