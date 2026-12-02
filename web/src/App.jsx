import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from 'motion/react'
import { obtenerCartera, obtenerPrevencionCuotas, registrarSeguimiento, subirArchivo } from './api.js'
import { FocoTutorial, claveAlerta } from './componentes/comunes.jsx'
import { CABECERA_RADAR, TEXTOS_RADAR, claveCuota, semanaDeCuota } from './radar.js'
import { CABECERA_CASOS, construirAlertaDesdeCuotas, evaluarEtapaCaso, resumirDosCuotas } from './casos.js'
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
  const [prevencionCuotas, setPrevencionCuotas] = useState(null)
  const [cuotaSeleccionada, setCuotaSeleccionada] = useState(null)
  const [semanaRadar, setSemanaRadar] = useState('todas')
  const [categoriaRadar, setCategoriaRadar] = useState('todas')
  const [busquedaRadar, setBusquedaRadar] = useState('')
  const [error, setError] = useState('')
  const [seleccion, setSeleccion] = useState(null)
  const [clientePrevencion, setClientePrevencion] = useState(null)
  const [busquedaClienteCasos, setBusquedaClienteCasos] = useState('')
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

  const anclaPendienteRef = useRef(null)

  const desplazarAAncla = useCallback((ancla) => {
    if (!ancla) return
    let intentos = 0
    const intentar = () => {
      const el = document.getElementById(ancla)
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' })
        anclaPendienteRef.current = null
        return
      }
      if (intentos < 20) {
        intentos += 1
        setTimeout(intentar, 60)
      } else {
        anclaPendienteRef.current = null
      }
    }
    setTimeout(intentar, 40)
  }, [])

  // Al cambiar de sección (también con atrás y adelante), la página vuelve arriba salvo cuando vamos a un ancla.
  useEffect(() => {
    if (!enPanel) return
    if (anclaPendienteRef.current) {
      desplazarAAncla(anclaPendienteRef.current)
      return
    }
    window.scrollTo({ top: 0 })
  }, [vista, enPanel, desplazarAAncla])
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
    anclaPendienteRef.current = ancla || null
    const cambiaVista = id !== vista || !enPanel
    if (cambiaVista) {
      navegar(`#panel/${id}`)
    } else if (ancla) {
      desplazarAAncla(ancla)
    } else {
      window.scrollTo({ top: 0 })
    }
  }

  function seleccionarCasoRepresentativo(mvp) {
    const criterio = mvp?.criterio || ''
    const etapaDeAlerta = (a) => evaluarEtapaCaso(a, cuotasPorCliente.get(a.codigo_cliente) ?? []).id

    if (criterio === 'dos_cuotas') {
      const enAlertas = alertas.find((a) => (cuotasPorCliente.get(a.codigo_cliente)?.length ?? 0) >= 2)
      if (enAlertas) return { tipo: 'alerta', valor: enAlertas }
      for (const [cod, lista] of cuotasPorCliente.entries()) {
        if (lista.length >= 2) return { tipo: 'prevencion', valor: cod }
      }
    }

    if (criterio === 'dia_4') {
      const enAlertas = alertas.find((a) => etapaDeAlerta(a) === 'meta_dia_4')
      if (enAlertas) return { tipo: 'alerta', valor: enAlertas }
      for (const [cod, lista] of cuotasPorCliente.entries()) {
        if (lista.some((r) => String(r.accion_recomendada || '').startsWith('Preventiva'))) {
          return { tipo: 'prevencion', valor: cod }
        }
      }
    }

    if (criterio === 'fraccionamiento') {
      const enAlertas = alertas.find((a) => etapaDeAlerta(a) === 'fraccionamiento')
      if (enAlertas) return { tipo: 'alerta', valor: enAlertas }
      for (const [cod, lista] of cuotasPorCliente.entries()) {
        if (lista.some((r) => String(r.accion_recomendada || '').startsWith('Alerta prioritaria'))) {
          return { tipo: 'prevencion', valor: cod }
        }
      }
    }

    if (!alertas.length) return null

    let elegido = null
    if (criterio === 'taller') {
      elegido = alertas.find((a) => etapaDeAlerta(a) === 'soporte_tecnico')
    } else if (criterio === 'primer_abono') {
      elegido =
        alertas.find(
          (a) =>
            a.estado_gestion === 'COBRANZA_ACTIVA_PRIORITARIA' &&
            String(a.carril_cliente || '').toLowerCase().includes('mora'),
        ) ?? alertas.find((a) => a.estado_gestion === 'COBRANZA_ACTIVA_PRIORITARIA')
    } else if (criterio === 'vispera') {
      elegido =
        alertas.find(
          (a) => a.mensaje_conductor && String(a.carril_cliente || '').toLowerCase().startsWith('al d'),
        ) ?? alertas.find((a) => a.mensaje_conductor)
    } else {
      elegido =
        alertas.find((a) => a.mensaje_conductor && a.estado_gestion === 'APOYO_PREVENTIVO') ??
        alertas.find((a) => a.mensaje_conductor)
    }
    return { tipo: 'alerta', valor: elegido ?? alertas[0] }
  }

  function abrirDesdeHallazgo(mvp) {
    if (mvp?.vista === 'casos' || mvp?.vista === 'celular') {
      const res = seleccionarCasoRepresentativo(mvp)
      if (res?.tipo === 'prevencion') {
        setFiltro('todos')
        setBusquedaClienteCasos('')
        setClientePrevencion(res.valor)
      } else if (res?.tipo === 'alerta' && res.valor) {
        setClientePrevencion(null)
        setFiltro('todos')
        setBusquedaClienteCasos('')
        setSeleccion(claveAlerta(res.valor))
      }
    }
    setGuiaMvp(mvp)
    irA(mvp.vista, mvp.ancla, true)
  }

  function verEnCelular(clave) {
    setSeleccion(clave)
    irA('celular')
  }

  function abrirCaso(clave) {
    setClientePrevencion(null)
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

  useEffect(() => {
    recargar()
    obtenerPrevencionCuotas()
      .then((res) => {
        setPrevencionCuotas(res)
        if (res?.registros?.length) {
          setCuotaSeleccionada((actual) => actual ?? claveCuota(res.registros[0]))
        }
      })
      .catch(() => {})
  }, [recargar])

  const alertas = useMemo(() => datos?.alertas ?? [], [datos])
  const alerta = alertas.find((a) => claveAlerta(a) === seleccion)
  const alertaPorCliente = useMemo(() => {
    const mapa = new Map()
    alertas.forEach((a) => {
      if (a.codigo_cliente && !mapa.has(a.codigo_cliente)) mapa.set(a.codigo_cliente, claveAlerta(a))
    })
    return mapa
  }, [alertas])

  function abrirDesdeCliente(codigoCliente) {
    setClientePrevencion(codigoCliente)
    setBusquedaClienteCasos('')
    const clave = alertaPorCliente.get(codigoCliente)
    if (clave) setSeleccion(clave)
    irA('casos')
  }

  function celularDesdeCliente(codigoCliente) {
    setClientePrevencion(codigoCliente)
    const clave = alertaPorCliente.get(codigoCliente)
    if (clave) verEnCelular(clave)
    else {
      const cuotasCli = cuotasPorCliente.get(codigoCliente)
      const sintetica = construirAlertaDesdeCuotas(codigoCliente, cuotasCli)
      if (sintetica) verEnCelular(claveAlerta(sintetica))
      else irA('celular')
    }
  }

  const cuotasPrevencion = useMemo(() => prevencionCuotas?.registros ?? [], [prevencionCuotas])
  const cuotasPorCliente = useMemo(() => {
    const mapa = new Map()
    for (const c of cuotasPrevencion) {
      if (!c.codigo_cliente) continue
      const lista = mapa.get(c.codigo_cliente) ?? []
      lista.push(c)
      mapa.set(c.codigo_cliente, lista)
    }
    return mapa
  }, [cuotasPrevencion])

  const clientesRapidos = useMemo(() => {
    const lista = []
    for (const [codigo, regs] of cuotasPorCliente.entries()) {
      const resumen = resumirDosCuotas(regs)
      const maxProb = Math.max(...regs.map((r) => Number(r.probabilidad || 0)))
      lista.push({
        codigo,
        unidad: alertaPorCliente.has(codigo) ? alertas.find((a) => a.codigo_cliente === codigo)?.codigo_unidad : codigo,
        maxProb,
        hayCascada: resumen.hayCascada,
      })
    }
    return lista.sort((a, b) => Number(b.hayCascada) - Number(a.hayCascada) || b.maxProb - a.maxProb)
  }, [cuotasPorCliente, alertaPorCliente, alertas])

  const sugerenciasClientes = useMemo(() => {
    const q = busquedaClienteCasos.trim().toLowerCase()
    const estadoDe = (a) => seguimiento[claveAlerta(a)]?.estado ?? 'pendiente'

    let alertasFiltradas = alertas
    if (filtro === 'Pendientes') alertasFiltradas = alertas.filter((a) => estadoDe(a) === 'pendiente')
    else if (filtro === 'Cerrados') alertasFiltradas = alertas.filter((a) => estadoDe(a) === 'cerrado')
    else if (filtro === 'Crítico') alertasFiltradas = alertas.filter((a) => a.nivel_riesgo === 'Crítico')
    else if (filtro === 'Preventivo') alertasFiltradas = alertas.filter((a) => a.nivel_riesgo === 'Preventivo')

    if (!q && filtro !== 'Todos') {
      return alertasFiltradas.slice(0, 8).map((a) => ({
        codigo: a.codigo_cliente || a.codigo_unidad,
        unidad: a.codigo_unidad,
        maxProb: Number(a.probabilidad_atraso || 0),
        hayCascada: Boolean(cuotasPorCliente.get(a.codigo_cliente) && resumirDosCuotas(cuotasPorCliente.get(a.codigo_cliente)).hayCascada),
        claveAlerta: claveAlerta(a),
      }))
    }

    if (!q) return clientesRapidos.slice(0, 8)

    const desdePrev = clientesRapidos.filter(
      (c) => c.codigo.toLowerCase().includes(q) || String(c.unidad || '').toLowerCase().includes(q),
    )
    const desdeAlertas = alertasFiltradas
      .filter(
        (a) =>
          !cuotasPorCliente.has(a.codigo_cliente) &&
          (String(a.codigo_unidad || '').toLowerCase().includes(q) ||
            String(a.codigo_cliente || '').toLowerCase().includes(q)),
      )
      .map((a) => ({
        codigo: a.codigo_cliente || a.codigo_unidad,
        unidad: a.codigo_unidad,
        maxProb: Number(a.probabilidad_atraso || 0),
        hayCascada: false,
        claveAlerta: claveAlerta(a),
      }))
    return [...desdePrev, ...desdeAlertas].slice(0, 8)
  }, [busquedaClienteCasos, clientesRapidos, alertas, cuotasPorCliente, filtro, seguimiento])

  const alertaActivaCasos = useMemo(() => {
    if (clientePrevencion) {
      const clave = alertaPorCliente.get(clientePrevencion)
      if (clave) {
        const encontrada = alertas.find((a) => claveAlerta(a) === clave)
        if (encontrada) return encontrada
      }
      const sintetica = construirAlertaDesdeCuotas(clientePrevencion, cuotasPorCliente.get(clientePrevencion) ?? [])
      if (sintetica) return sintetica
    }
    return alerta
  }, [clientePrevencion, alertaPorCliente, alertas, cuotasPorCliente, alerta])

  const cuotasClienteActivo = useMemo(() => {
    const cod = alertaActivaCasos?.codigo_cliente
    return cod ? cuotasPorCliente.get(cod) ?? [] : []
  }, [alertaActivaCasos, cuotasPorCliente])

  const alertasParaCelular = useMemo(
    () => (alertaActivaCasos?.esSintetica ? [alertaActivaCasos, ...alertas] : alertas),
    [alertaActivaCasos, alertas],
  )
  const cuotasVentana = useMemo(() => {
    if (semanaRadar === 'todas') return cuotasPrevencion
    return cuotasPrevencion.filter((c) => semanaDeCuota(c) === semanaRadar)
  }, [cuotasPrevencion, semanaRadar])

  const metricasRadar = useMemo(() => {
    const base = cuotasVentana
    const clientesUnicos = new Set(base.map((c) => c.codigo_cliente)).size
    const prioritarias = base.filter((c) => c.accion_recomendada.startsWith('Alerta prioritaria')).length
    const autoReg = base.filter((c) => c.accion_recomendada.startsWith('Auto-regularización')).length
    const prepagadas = base.filter((c) => c.accion_recomendada.startsWith('Prepagada')).length
    const sinGestion = autoReg + prepagadas

    const porDia = new Map()
    for (const c of base) {
      const f = String(c.fecha_esperada || '').slice(0, 10)
      if (!f) continue
      const cur = porDia.get(f) ?? { dia: f, total: 0, riesgoAlto: 0 }
      cur.total += 1
      if (Number(c.probabilidad || 0) >= 0.42) cur.riesgoAlto += 1
      porDia.set(f, cur)
    }
    const agendaDiaria = Array.from(porDia.values())
      .sort((a, b) => a.dia.localeCompare(b.dia))
      .map((d) => ({ ...d, etiqueta: Number(d.dia.slice(8, 10)) }))
    const maxDia = Math.max(1, ...agendaDiaria.map((d) => d.riesgoAlto))

    const totalN = Math.max(1, base.length)
    const tramo7Mas = base.filter(
      (c) => Number(c.dias_atraso_esperados || 0) >= 7 || Number(c.probabilidad || 0) >= 0.7,
    ).length
    const tramo46 = base.filter(
      (c) =>
        !(Number(c.dias_atraso_esperados || 0) >= 7 || Number(c.probabilidad || 0) >= 0.7) &&
        Number(c.dias_atraso_esperados || 0) >= 4,
    ).length
    const tramo03 = Math.max(0, base.length - tramo46 - tramo7Mas)
    const horizontePago = [
      { etiqueta: '0–3 días', cantidad: tramo03, pct: (tramo03 / totalN) * 100, color: '#067647' },
      { etiqueta: '4–6 días', cantidad: tramo46, pct: (tramo46 / totalN) * 100, color: '#F6B51E' },
      { etiqueta: '7+ días', cantidad: tramo7Mas, pct: (tramo7Mas / totalN) * 100, color: '#D9480F' },
    ]

    return {
      clientesAlDia: clientesUnicos,
      cuotasPrioritarias: prioritarias,
      sinLlamada: sinGestion,
      autoReg,
      prepagadas,
      totalCuotas: base.length,
      agendaDiaria,
      maxDia,
      horizontePago,
    }
  }, [cuotasVentana])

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
    setClientePrevencion(null)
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

  const gestionados = alertas.filter((a) => (seguimiento[claveAlerta(a)]?.estado ?? 'pendiente') !== 'pendiente').length
  const primeraCuota = cuotasVentana[0] ?? cuotasPrevencion[0] ?? null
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
        semana="2–15 nov"
        gestionados={gestionados}
        total={alertas.length}
        enLinea={datos.enLinea}
        origen={datos.origen}
        onCambiarDatos={() => entradaArchivo.current?.click()}
        onPortada={irAPortada}
        onSalir={() => { guardarSesion(null); setUsuario(null); irAPortada() }}
      />
      <input ref={entradaArchivo} type="file" accept=".csv,.parquet" className="hidden" onChange={alSubir} />
      <div className={vista === 'resultados' || vista === 'prevencion' || vista === 'lizzo' ? 'w-full pt-4 pb-24' : 'mx-auto max-w-7xl px-4 pt-8 pb-32 sm:px-6 lg:px-8'}>
        {error && <p role="alert" className={vista === 'resultados' || vista === 'prevencion' || vista === 'lizzo' ? 'mx-auto mb-4 max-w-7xl rounded-lg bg-coral/10 px-4 py-3 text-sm text-coral sm:px-6 lg:px-8' : 'mb-4 rounded-lg bg-coral/10 px-4 py-3 text-sm text-coral'}>{error}</p>}

        <motion.main key={vista} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.18, ease: 'easeOut' }}>
        {vista === 'radar' && (
          <div className="space-y-8">
            <section className="grid items-stretch gap-10 rounded-3xl border border-white/70 bg-white/80 px-6 py-10 shadow-[0_24px_60px_-40px_rgba(7,15,63,.45)] backdrop-blur-md lg:grid-cols-[1fr_1.08fr] lg:px-12 lg:py-12">
              <div className="flex flex-col justify-between gap-6">
                <div>
                <p className="mb-5 inline-flex flex-wrap items-center gap-2 rounded-full border border-tinta/10 bg-white py-1 pr-3 pl-1 text-xs font-medium text-tinta sm:text-sm">
                  <span className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-tinta px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-white">
                    <span className="size-1.5 rounded-full bg-acento" />
                    {CABECERA_RADAR.insignia}
                  </span>
                  <span>{CABECERA_RADAR.ventana}</span>
                  <span className="text-niebla">·</span>
                  <span className="text-niebla">{CABECERA_RADAR.subtituloInsignia}</span>
                </p>

                <motion.h1
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
                  className="font-display text-4xl font-semibold leading-[1.02] tracking-[-0.045em] text-tinta sm:text-5xl lg:text-[3.4rem]"
                >
                  <span className="resalte">
                    <Contador valor={metricasRadar.clientesAlDia} /> {CABECERA_RADAR.tituloInicio}
                  </span>
                  {CABECERA_RADAR.tituloResalte}
                </motion.h1>

                <p className="mt-5 max-w-xl text-base leading-relaxed text-tinta/80 sm:text-lg">
                  {CABECERA_RADAR.bajada}
                </p>

                <dl className="mt-8 grid grid-cols-3 items-stretch gap-4 border-t border-linea pt-6 sm:gap-6">
                  {[
                    {
                      etiqueta: CABECERA_RADAR.kpis[0].etiqueta,
                      valor: metricasRadar.clientesAlDia,
                      subtitulo: `${metricasRadar.totalCuotas} ${CABECERA_RADAR.kpis[0].sufijoSubtitulo}`,
                      clase: 'text-tinta',
                    },
                    {
                      etiqueta: CABECERA_RADAR.kpis[1].etiqueta,
                      valor: metricasRadar.cuotasPrioritarias,
                      subtitulo: CABECERA_RADAR.kpis[1].subtitulo,
                      clase: 'text-coral',
                    },
                    {
                      etiqueta: CABECERA_RADAR.kpis[2].etiqueta,
                      valor: metricasRadar.sinLlamada,
                      subtitulo: `${metricasRadar.autoReg} ${CABECERA_RADAR.kpis[2].subtituloAuto} · ${metricasRadar.prepagadas} ${CABECERA_RADAR.kpis[2].subtituloPre}`,
                      clase: 'text-turquesa',
                    },
                  ].map((kpi, idx) => (
                    <motion.div
                      key={kpi.etiqueta}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.12 + idx * 0.08, duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
                      className="flex flex-col justify-between"
                    >
                      <dt className="text-xs font-medium leading-snug text-niebla">{kpi.etiqueta}</dt>
                      <div>
                        <dd className={`mt-2 font-display text-3xl font-semibold tabular-nums sm:text-4xl ${kpi.clase}`}>
                          <Contador valor={kpi.valor} />
                        </dd>
                        <p className="mt-1 text-[11px] leading-snug text-niebla">{kpi.subtitulo}</p>
                      </div>
                    </motion.div>
                  ))}
                </dl>

                {primeraCuota && (
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3, duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
                    className="mt-8 flex items-end gap-3"
                  >
                    <Mascota estado="idea" tamano={72} className="hidden sm:block" />
                    <div className="max-w-md rounded-2xl bg-fondo px-4 py-3.5 sm:mb-3 sm:rounded-bl-sm">
                      <p className="text-sm leading-relaxed text-tinta">
                        <Mascota estado="idea" tamano={40} className="float-left mr-3 mb-1 sm:hidden" />
                        {CABECERA_RADAR.saludoCompaInicio}
                        <b>{primeraCuota.codigo_cliente}</b>
                        {CABECERA_RADAR.saludoCompaConector}
                        <b>{primeraCuota.n_cuota}</b>
                        {CABECERA_RADAR.saludoCompaCierre}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <InteractiveHoverButton
                          onClick={() => abrirDesdeCliente(primeraCuota.codigo_cliente)}
                          className="w-auto px-4 py-2 text-sm font-bold"
                        >
                          {CABECERA_RADAR.botonFicha}
                        </InteractiveHoverButton>
                        <InteractiveHoverButton
                          onClick={() => {
                            setCategoriaRadar('todas')
                            setCuotaSeleccionada(claveCuota(primeraCuota))
                            document.getElementById('radar-preventivo')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                          }}
                          className="w-auto px-4 py-2 text-sm font-bold"
                        >
                          {CABECERA_RADAR.botonSenalar}
                        </InteractiveHoverButton>
                        <InteractiveHoverButton
                          onClick={() => setChatAbierto(true)}
                          className="w-auto px-4 py-2 text-sm font-bold"
                        >
                          {CABECERA_RADAR.botonChat}
                        </InteractiveHoverButton>
                      </div>
                    </div>
                  </motion.div>
                )}
                </div>

                <div className="flex flex-1 flex-col justify-between gap-5 rounded-3xl border border-tinta/10 bg-fondo/80 p-5 sm:p-6">
                  <div>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-niebla">Alertas por fecha de vencimiento</span>
                      <span className="text-[11px] font-medium text-niebla">Cuotas en riesgo alto cada día</span>
                    </div>
                    <div className="mt-4 grid grid-cols-14 items-end gap-1 border-b border-tinta/10 pb-1.5" style={{ gridTemplateColumns: `repeat(${Math.max(1, metricasRadar.agendaDiaria.length)}, minmax(0, 1fr))` }}>
                      {metricasRadar.agendaDiaria.map((d) => {
                        const hRiesgo = Math.max(12, (d.riesgoAlto / metricasRadar.maxDia) * 100)
                        return (
                          <div
                            key={d.dia}
                            title={`${d.etiqueta} nov · ${d.riesgoAlto} alertas de ${d.total} cuotas`}
                            className="group flex h-28 flex-col items-center justify-end"
                          >
                            <span className="mb-1 text-[10px] font-bold tabular-nums text-tinta/80">{d.riesgoAlto}</span>
                            <div
                              className="w-full rounded-t-md bg-[#D9480F]/85 transition-colors group-hover:bg-[#D9480F]"
                              style={{ height: `${hRiesgo * 0.78}%` }}
                            />
                          </div>
                        )
                      })}
                    </div>
                    <div
                      className="mt-1.5 grid gap-1 text-center text-[10px] font-semibold tabular-nums text-niebla"
                      style={{ gridTemplateColumns: `repeat(${Math.max(1, metricasRadar.agendaDiaria.length)}, minmax(0, 1fr))` }}
                    >
                      {metricasRadar.agendaDiaria.map((d) => (
                        <span key={d.dia}>{d.etiqueta}</span>
                      ))}
                    </div>
                    <p className="mt-1 text-center text-[10px] font-semibold uppercase tracking-wider text-niebla/80">
                      Noviembre
                    </p>
                  </div>

                  <div className="border-t border-tinta/10 pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-niebla">Tiempo estimado de pago</span>
                      <span className="text-[11px] font-medium text-niebla">Proyección sobre {metricasRadar.totalCuotas} cuotas</span>
                    </div>
                    <div className="mt-2.5 flex h-3 overflow-hidden rounded-full bg-white p-0.5 shadow-inner">
                      {metricasRadar.horizontePago.map((h) => (
                        <div
                          key={h.etiqueta}
                          style={{ width: `${h.pct}%`, background: h.color }}
                          className="h-full first:rounded-l-full last:rounded-r-full"
                        />
                      ))}
                    </div>
                    <dl className="mt-3 grid grid-cols-3 gap-2.5">
                      {metricasRadar.horizontePago.map((h) => (
                        <div key={h.etiqueta} className="rounded-2xl bg-white px-3 py-2.5">
                          <dt className="flex items-center gap-1.5 text-[11px] font-medium text-niebla">
                            <span className="size-2 rounded-full" style={{ background: h.color }} />
                            {h.etiqueta}
                          </dt>
                          <dd className="mt-0.5 font-display text-lg font-extrabold tabular-nums text-tinta">
                            {h.cantidad} <span className="text-[11px] font-semibold text-niebla">{h.pct.toFixed(0)}%</span>
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                </div>
              </div>

              <FocoTutorial
                id="radar-preventivo"
                activo={guiaMvp?.vista === 'radar' && guiaMvp?.ancla === 'radar-preventivo'}
                texto={guiaMvp?.guia}
                onCerrar={() => setGuiaMvp(null)}
              >
                <div className="banda rounded-3xl p-5 text-white shadow-[0_30px_60px_-30px_rgba(7,15,63,.6)] sm:p-6">
                <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="flex items-center gap-2 font-display text-2xl font-semibold">
                    <span className="size-2 rounded-full bg-acento" />
                    {TEXTOS_RADAR.titulo}
                  </h2>
                  <p className="text-xs text-white/75">{TEXTOS_RADAR.subtitulo}</p>
                </div>
                {prevencionCuotas ? (
                  <Radar
                    cuotas={cuotasVentana}
                    seleccion={cuotaSeleccionada}
                    onSeleccionar={setCuotaSeleccionada}
                    categoriaActiva={categoriaRadar}
                    onFiltrarCategoria={setCategoriaRadar}
                    onAbrirCaso={abrirDesdeCliente}
                    onVerCelular={celularDesdeCliente}
                  />
                ) : (
                  <div className="grid aspect-square place-items-center rounded-2xl bg-white/5 text-sm text-white/75">
                    {TEXTOS_RADAR.cargando}
                  </div>
                )}
                </div>
              </FocoTutorial>
            </section>

            <div id="cola-prioritaria" className="scroll-mt-32">
              <Cola
                cuotas={cuotasPrevencion}
                seleccion={cuotaSeleccionada}
                onSeleccionar={setCuotaSeleccionada}
                semana={semanaRadar}
                onSemana={setSemanaRadar}
                categoria={categoriaRadar}
                onCategoria={setCategoriaRadar}
                busqueda={busquedaRadar}
                onBusqueda={setBusquedaRadar}
                onAbrirCaso={abrirDesdeCliente}
                onVerCelular={celularDesdeCliente}
              />
            </div>

            <section className="flex flex-col gap-5 rounded-3xl border border-white/70 bg-white/85 px-6 py-6 shadow-[0_20px_50px_-35px_rgba(7,15,63,.35)] backdrop-blur-md sm:flex-row sm:items-center sm:justify-between lg:px-12">
              <p className="text-base text-tinta sm:text-lg">
                <b>{metricasRadar.totalCuotas}</b>
                {CABECERA_RADAR.resumenColaInicio}
                <b>{metricasRadar.cuotasPrioritarias}</b>
                {CABECERA_RADAR.resumenColaMedio}
              </p>
              <div className="flex flex-wrap gap-3">
                <InteractiveHoverButton
                  onClick={() => (primeraCuota ? abrirDesdeCliente(primeraCuota.codigo_cliente) : irA('casos'))}
                  className="w-auto px-6 py-2.5 text-sm font-bold"
                >
                  {CABECERA_RADAR.botonIrCasos}
                </InteractiveHoverButton>
                <InteractiveHoverButton
                  onClick={() => irA('prevencion')}
                  className="w-auto px-6 py-2.5 text-sm font-bold"
                >
                  {CABECERA_RADAR.botonIrPrevencion}
                </InteractiveHoverButton>
              </div>
            </section>
          </div>
        )}

        {vista === 'casos' && (
          <div className="space-y-6 pb-8">
            <section className="banda relative overflow-hidden rounded-3xl p-6 text-white shadow-[0_24px_60px_-32px_rgba(7,15,63,.55)] sm:p-8">
              <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
                <div
                  className="absolute -top-24 right-[8%] size-[340px] rounded-full blur-[90px]"
                  style={{ background: 'radial-gradient(circle, rgba(246, 181, 30, 0.28) 0%, transparent 72%)' }}
                />
                <div
                  className="absolute -bottom-24 left-[5%] size-[320px] rounded-full blur-[95px]"
                  style={{ background: 'radial-gradient(circle, rgba(133, 200, 255, 0.22) 0%, transparent 72%)' }}
                />
              </div>

              <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                <div className="max-w-2xl">
                  <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-white/15 bg-white/10 py-1 pr-3 pl-1.5 text-xs font-medium text-white backdrop-blur-md">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F6B51E] px-2.5 py-0.5 text-[11px] font-bold text-[#070F3F]">
                      <span className="size-1.5 rounded-full bg-[#070F3F]" />
                      {CABECERA_CASOS.insignia}
                    </span>
                    <span className="text-white/85">{CABECERA_CASOS.ventana}</span>
                  </div>
                  <h1 className="mt-3 font-display text-3xl font-extrabold leading-[1.06] tracking-[-0.04em] text-white sm:text-4xl">
                    {CABECERA_CASOS.titulo}
                  </h1>
                  <p className="mt-2 text-sm leading-relaxed text-white/80 sm:text-base">
                    {CABECERA_CASOS.bajada}
                  </p>
                  <div className="mt-4 inline-flex flex-wrap items-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs text-white/90">
                    <span className="font-bold text-[#FDE68A]">{CABECERA_CASOS.reglaEntradaEtiqueta}</span>
                    <span className="text-white/60">·</span>
                    <span>{CABECERA_CASOS.reglaEntradaTexto}</span>
                  </div>
                </div>

                <dl className="grid grid-cols-3 gap-3 lg:shrink-0">
                  {[
                    [alertas.length, 'Casos en cola'],
                    [alertas.filter((a) => (seguimiento[claveAlerta(a)]?.estado ?? 'pendiente') === 'pendiente').length, 'Pendientes'],
                    [gestionados, 'Gestionados'],
                  ].map(([val, lbl]) => (
                    <div key={lbl} className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-center backdrop-blur-md">
                      <dt className="text-[11px] font-medium text-white/75">{lbl}</dt>
                      <dd className="mt-1 font-display text-2xl font-extrabold tabular-nums text-white sm:text-3xl">{val}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </section>

            <section className="rounded-3xl border border-tinta/10 bg-white p-5 shadow-[0_18px_45px_-30px_rgba(7,15,63,.22)] sm:p-6">
              <div className="grid gap-4 lg:grid-cols-[1fr_auto] lg:items-end">
                <div>
                  <label htmlFor="buscador-rapido-casos" className="block text-[11px] font-bold uppercase tracking-wider text-niebla">
                    {CABECERA_CASOS.buscarClienteEtiqueta}
                  </label>
                  <input
                    id="buscador-rapido-casos"
                    value={busquedaClienteCasos}
                    onChange={(e) => setBusquedaClienteCasos(e.target.value)}
                    placeholder={CABECERA_CASOS.buscarClientePlaceholder}
                    className="mt-1.5 w-full rounded-full border border-tinta/12 bg-fondo/80 py-2 pr-4 pl-4 text-sm text-tinta placeholder:text-niebla/70 outline-none transition-shadow focus:ring-2 focus:ring-[#85C8FF]"
                  />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-niebla">
                    {CABECERA_CASOS.selectorEstadoEtiqueta}
                  </p>
                  <div
                    className="mt-1.5 flex max-w-full overflow-x-auto rounded-full border border-tinta/10 bg-fondo/80 p-1 [scrollbar-width:none]"
                    role="tablist"
                    aria-label={CABECERA_CASOS.selectorEstadoEtiqueta}
                  >
                    {CABECERA_CASOS.estadosFiltro.map((estado) => (
                      <button
                        key={estado}
                        type="button"
                        role="tab"
                        aria-selected={filtro === estado}
                        onClick={() => setFiltro(estado)}
                        className={`relative shrink-0 cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                          filtro === estado ? 'text-white' : 'text-niebla hover:text-tinta'
                        }`}
                      >
                        {filtro === estado && (
                          <motion.span
                            layoutId="casos-estado-activo"
                            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                            className="absolute inset-0 rounded-full bg-tinta"
                          />
                        )}
                        <span className="relative z-10">{estado}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-4 border-t border-tinta/10 pt-4">
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-niebla">
                  {CABECERA_CASOS.sugeridosEtiqueta}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                {sugerenciasClientes.length === 0 ? (
                  <span className="text-xs text-niebla">{CABECERA_CASOS.sinResultadosCliente}</span>
                ) : (
                  sugerenciasClientes.map((item) => {
                    const activo =
                      alertaActivaCasos?.codigo_cliente === item.codigo ||
                      (!alertaActivaCasos?.codigo_cliente && alertaActivaCasos?.codigo_unidad === item.unidad)
                    return (
                      <button
                        key={`${item.codigo}-${item.unidad}`}
                        type="button"
                        onClick={() => {
                          if (item.claveAlerta) {
                            seleccionar(item.claveAlerta)
                          } else {
                            setClientePrevencion(item.codigo)
                          }
                          setBusquedaClienteCasos('')
                        }}
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-all ${
                          activo
                            ? 'border-tinta bg-tinta text-white shadow-xs'
                            : item.hayCascada
                              ? 'border-[#D9480F]/30 bg-[#FFF1EB] text-[#D9480F] hover:bg-[#FFE4D6]'
                              : 'border-tinta/12 bg-fondo/80 text-tinta hover:bg-gris-claro'
                        }`}
                      >
                        <span className="tabular-nums">{item.codigo || item.unidad}</span>
                        <span className="tabular-nums opacity-75">{Math.round(item.maxProb * 100)}%</span>
                        {item.hayCascada && (
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                              activo ? 'bg-[#F6B51E] text-[#070F3F]' : 'bg-[#D9480F] text-white'
                            }`}
                          >
                            {CABECERA_CASOS.etiquetaCascada}
                          </span>
                        )}
                      </button>
                    )
                  })
                )}
                {clientePrevencion && (
                  <button
                    type="button"
                    onClick={() => setClientePrevencion(null)}
                    className="ml-auto cursor-pointer rounded-full border border-tinta/15 bg-fondo px-3 py-1 text-xs font-semibold text-tinta transition-colors hover:bg-gris-claro"
                  >
                    {CABECERA_CASOS.limpiarCliente}
                  </button>
                )}
                </div>
              </div>
            </section>

            <div id="ficha">
              <Ficha
                alerta={alertaActivaCasos}
                cuotasCliente={cuotasClienteActivo}
                aprobado={alertaActivaCasos ? aprobados[claveAlerta(alertaActivaCasos)] : undefined}
                onAprobar={(texto) => {
                  const cl = claveAlerta(alertaActivaCasos)
                  setAprobados((a) => ({ ...a, [cl]: texto }))
                  cambiarSeguimiento(cl, 'contactado', 'Mensaje de WhatsApp aprobado y enviado')
                }}
                caso={alertaActivaCasos ? seguimiento[claveAlerta(alertaActivaCasos)] : undefined}
                onCambiarSeguimiento={(estado, nota) => cambiarSeguimiento(claveAlerta(alertaActivaCasos), estado, nota)}
                onVerPerfil={() => setPerfilDe(claveAlerta(alertaActivaCasos))}
                acuerdo={alertaActivaCasos ? acuerdos[claveAlerta(alertaActivaCasos)] : undefined}
                onVerCelular={() => verEnCelular(claveAlerta(alertaActivaCasos))}
                guiaMvp={guiaMvp?.vista === 'casos' ? guiaMvp : null}
                onCerrarGuia={() => setGuiaMvp(null)}
              />
            </div>
          </div>
        )}

        {vista === 'lizzo' && (
          <Puntualidad
            cuotas={cuotasPrevencion}
            onAbrirCaso={abrirDesdeCliente}
            onVerCelular={celularDesdeCliente}
            guiaMvp={guiaMvp?.vista === 'lizzo' ? guiaMvp : null}
            onCerrarGuia={() => setGuiaMvp(null)}
          />
        )}

        {vista === 'resultados' && <Resultados onProbarEnMvp={abrirDesdeHallazgo} />}

        {vista === 'celular' && (
          <CelularConductor
            alertas={alertasParaCelular}
            acuerdos={acuerdos}
            onAcuerdo={registrarAcuerdo}
            seleccionInicial={seleccion}
            onCambiarCaso={setSeleccion}
            pestanaInicial={guiaMvp?.vista === 'celular' ? guiaMvp?.pestana : null}
            guiaMvp={guiaMvp?.vista === 'celular' ? guiaMvp : null}
            onCerrarGuia={() => setGuiaMvp(null)}
          />
        )}

        {vista === 'prevencion' && (
          <Prevencion
            onAbrirCaso={abrirDesdeCliente}
            onVerCelular={celularDesdeCliente}
            guiaMvp={guiaMvp?.vista === 'prevencion' ? guiaMvp : null}
            onCerrarGuia={() => setGuiaMvp(null)}
          />
        )}
        </motion.main>

        <footer className={`${vista === 'resultados' || vista === 'prevencion' || vista === 'lizzo' ? 'mx-auto max-w-7xl px-6 sm:px-8' : 'px-6'} mt-10 grid gap-8 rounded-3xl border border-white/70 bg-white/85 backdrop-blur-md py-10 text-sm sm:grid-cols-3 lg:px-12`}>
          <div>
            <p className="font-display text-lg font-semibold">Compa</p>
            <p className="mt-2 leading-relaxed text-niebla">El aliado inteligente de Lizzo para nuestros taxistas y asesores. Une IA y telemetría vehicular para acompañar cada jornada.</p>
          </div>
          <div>
            <p className="font-display text-lg font-semibold">Solución</p>
            <p className="mt-2 leading-relaxed text-niebla">Análisis predictivo que interpreta las señales de la ruta antes del atraso, activando acuerdos preventivos y asistencia automatizada para tender la mano a tiempo.</p>
          </div>
          <div>
            <p className="font-display text-lg font-semibold">Impacto</p>
            <p className="mt-2 leading-relaxed text-niebla">Mayor precisión al acordar, menos desgaste al cobrar y más cuotas al día con total tranquilidad para todos.</p>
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
        {perfilDe && alertasParaCelular.find((a) => claveAlerta(a) === perfilDe) && (
          <PerfilVehiculo
            key={perfilDe}
            alerta={alertasParaCelular.find((a) => claveAlerta(a) === perfilDe)}
            cuotasCliente={cuotasPorCliente.get(alertasParaCelular.find((a) => claveAlerta(a) === perfilDe)?.codigo_cliente) ?? []}
            enLinea={datos.enLinea}
            caso={seguimiento[perfilDe]}
            onCambiarSeguimiento={(estado, nota) => cambiarSeguimiento(perfilDe, estado, nota)}
            onCerrar={() => setPerfilDe(null)}
          />
        )}
      </AnimatePresence>
      <ChatCompa abierto={chatAbierto} onCerrar={() => setChatAbierto(false)} enLinea={datos.enLinea} modo={datos.modo_agente} iaBloqueada={datos.ia_bloqueada_por_datos_reales} resumenCartera={datos.resumen} />
    </>
  )
}
