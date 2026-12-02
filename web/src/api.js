// Conexión con la API de Compa. Si la API no responde, se usan los datos de demostración
// de public/demo.json para que la web siempre se pueda presentar.

let demo = null

async function cargarDemo() {
  if (!demo) {
    const r = await fetch('/demo.json')
    demo = await r.json()
  }
  return demo
}

async function pedir(ruta, opciones) {
  const r = await fetch(ruta, opciones)
  if (!r.ok) {
    const cuerpo = await r.json().catch(() => ({}))
    throw new Error(cuerpo.detail || `La API respondió ${r.status}`)
  }
  return r.json()
}

export async function obtenerCartera() {
  try {
    const datos = await pedir('/api/cartera')
    return { ...datos, enLinea: true }
  } catch {
    const datos = await cargarDemo()
    return { ...datos, enLinea: false }
  }
}

export async function subirArchivo(archivo) {
  const formulario = new FormData()
  formulario.append('archivo', archivo)
  const datos = await pedir('/api/cargar', { method: 'POST', body: formulario })
  return { ...datos, enLinea: true }
}

export async function preguntarACompa(texto, historial = [], resumenCartera = null) {
  return pedir('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ texto, historial, resumenCartera }),
  })
}

function simularLocal(datos, { cupo, critico, bateriaDias }) {
  const clave = String(Math.round(cupo * 100))
  const base = datos.simulaciones_cupo?.[clave] ?? datos.resumen
  const gest = { ...(base.por_gestion || {}) }
  const llaves = Object.keys(gest)
  const total = Math.max(1, base.alertas_en_cupo || llaves.reduce((a, k) => a + gest[k], 0))

  // Ajustar distribución por tramo crítico (referencia 10 %)
  const kCrit = llaves.find((k) => /escalar|cobranza firme|priorit|cr[ií]tic|llamada/i.test(k))
  const kPrev = llaves.find((k) => /apoyo preventivo|recordatorio|prevent|acuerdo/i.test(k) && k !== kCrit)
  if (kCrit && kPrev) {
    const critEfectivo = Math.min(critico, cupo)
    const deltaCrit = Math.round(((critEfectivo - Math.min(0.1, cupo)) / Math.max(0.05, cupo)) * total * 0.45)
    const mov = Math.max(-gest[kCrit], Math.min(gest[kPrev], deltaCrit))
    gest[kCrit] += mov
    gest[kPrev] -= mov
  }

  // Ajustar distribución por días de batería baja (referencia 2 días)
  const kTec = llaves.find((k) => /taller|siniestro|t[eé]cnic|bater[ií]a|soporte|revisi[oó]n/i.test(k))
  const kDestino = kPrev || llaves.find((k) => k !== kTec)
  if (kTec && kDestino && kTec !== kDestino) {
    const deltaBat = Math.round(((2 - bateriaDias) / 9) * total * 0.25)
    const movBat = Math.max(-gest[kTec], Math.min(gest[kDestino], deltaBat))
    gest[kTec] += movBat
    gest[kDestino] -= movBat
  }

  return {
    actual: datos.resumen,
    simulado: { ...base, por_gestion: gest },
    aplicado: false,
  }
}

export async function simular({ cupo, critico, bateriaDias, aplicar = false }, enLinea) {
  if (enLinea) {
    try {
      return await pedir('/api/simular', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cupo, critico, bateria_dias: bateriaDias, aplicar }),
      })
    } catch {
      const datos = await cargarDemo()
      return simularLocal(datos, { cupo, critico, bateriaDias })
    }
  }
  const datos = await cargarDemo()
  return simularLocal(datos, { cupo, critico, bateriaDias })
}

export async function obtenerPerfil(unidad, enLinea) {
  if (enLinea) return pedir(`/api/perfil/${encodeURIComponent(unidad)}`)
  const datos = await cargarDemo()
  const perfil = datos.perfiles?.[unidad]
  if (!perfil) throw new Error('No hay perfil de esta unidad en los datos de demostración.')
  return perfil
}

export async function registrarSeguimiento({ clave, estado, nota = '' }, enLinea) {
  if (!enLinea) return null
  return pedir('/api/seguimiento', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ clave, estado, nota }),
  })
}

export async function reiniciarSeguimiento(enLinea) {
  if (enLinea) await pedir('/api/seguimiento', { method: 'DELETE' })
}

// Entregable oficial (codigo_cliente, fecha_corte, probabilidad). Sin API, se arma con los
// datos de demostración para que la sección y la descarga funcionen igual.
const COLUMNAS_ENTREGABLE = ['codigo_cliente', 'fecha_corte', 'probabilidad']

function nivelEntregable(p) {
  if (p >= 0.7) return 'Crítico'
  if (p >= 0.45) return 'Alto'
  if (p >= 0.2) return 'Moderado'
  return 'Bajo'
}

function resumenLocal(registros, origen) {
  const probs = registros.map((r) => r.probabilidad).sort((a, b) => a - b)
  const n = probs.length
  const q = (f) => (n ? probs[Math.min(n - 1, Math.floor(f * (n - 1)))] : 0)
  const niveles = ['Crítico', 'Alto', 'Moderado', 'Bajo']
  const conteo = Object.fromEntries(niveles.map((x) => [x, 0]))
  registros.forEach((r) => { conteo[r.nivel_riesgo] += 1 })
  const rangos = ['0-20 %', '20-40 %', '40-60 %', '60-80 %', '80-100 %']
  const hist = [0, 0, 0, 0, 0]
  probs.forEach((p) => { hist[Math.min(4, Math.floor(p / 0.2))] += 1 })
  return {
    fecha_corte: registros[0]?.fecha_corte ?? '',
    origen,
    columnas_csv: COLUMNAS_ENTREGABLE,
    estadisticas: {
      total_clientes: n,
      probabilidad_media: n ? probs.reduce((a, b) => a + b, 0) / n : 0,
      probabilidad_mediana: q(0.5),
      probabilidad_p90: q(0.9),
      probabilidad_min: probs[0] ?? 0,
      probabilidad_max: probs[n - 1] ?? 0,
      por_nivel: niveles.map((x) => ({ nivel: x, cantidad: conteo[x], porcentaje: n ? Math.round((conteo[x] / n) * 1000) / 10 : 0 })),
      histograma: rangos.map((rango, i) => ({ rango, cantidad: hist[i] })),
    },
    registros: [...registros].sort((a, b) => b.probabilidad - a.probabilidad || a.codigo_cliente.localeCompare(b.codigo_cliente)),
  }
}

// La API responde con lista vacía (o datos de demostración) cuando en esta computadora no están los
// CSV del pipeline. En ese caso se usan los JSON exportados en public/, que traen las predicciones
// reales: así el panel nunca muestra ceros por faltar un archivo local.
function conDatosReales(datos) {
  const vacio = !datos?.registros?.length
  const demo = /demostraci|vac[ií]o/i.test(String(datos?.origen ?? ''))
  if (vacio || demo) throw new Error('La API no tiene los datos reales en esta computadora')
  return datos
}

export async function obtenerEntregable() {
  try {
    const datos = conDatosReales(await pedir('/api/entregable'))
    return { ...datos, enLinea: true }
  } catch {
    try {
      const datos = await pedir('/entregable_1.json')
      return { ...datos, enLinea: false }
    } catch {
      const d = await cargarDemo()
      const fecha = '2026-11-01'
      const porCliente = new Map()
      d.alertas.forEach((a) => {
        const p = Math.round(Number(a.probabilidad_atraso) * 10000) / 10000
        if (!porCliente.has(a.codigo_cliente) || porCliente.get(a.codigo_cliente) < p) porCliente.set(a.codigo_cliente, p)
      })
      const orden = [...porCliente].sort((a, b) => b[1] - a[1])
      const corte20 = Math.max(1, Math.ceil(orden.length * 0.2))
      const topSet = new Set(orden.slice(0, corte20).map(([c]) => c))
      const acciones = { 'Crítico': 'Gestión prioritaria', Alto: 'Acuerdo preventivo', Moderado: 'Recordatorio amable', Bajo: 'Monitoreo' }
      const carrilPorCli = new Map(d.alertas.map((a) => [a.codigo_cliente, a.carril_cliente || '—']))
      const registros = [...porCliente].map(([codigo_cliente, probabilidad]) => {
        const nivel = nivelEntregable(probabilidad)
        return {
          codigo_cliente,
          fecha_corte: fecha,
          probabilidad,
          nivel_riesgo: nivel,
          en_cupo_20: topSet.has(codigo_cliente) ? 'Top 20 %' : 'Seguimiento',
          situacion_previa: carrilPorCli.get(codigo_cliente) || '—',
          accion_sugerida: acciones[nivel] || 'Monitoreo',
        }
      })
      return { ...resumenLocal(registros, 'datos de demostración (sin API)'), enLinea: false }
    }
  }
}

export function csvDesdeRegistros(registros) {
  const filas = [...registros].sort((a, b) => a.codigo_cliente.localeCompare(b.codigo_cliente))
  return [
    COLUMNAS_ENTREGABLE.join(','),
    ...filas.map((r) => `${r.codigo_cliente},${r.fecha_corte},${Number(r.probabilidad).toFixed(4)}`),
  ].join('\n') + '\n'
}

export async function obtenerEntregableCuotas() {
  try {
    const datos = conDatosReales(await pedir('/api/entregable-cuotas'))
    return { ...datos, enLinea: true }
  } catch {
    try {
      const datos = await pedir('/entregable_2.json')
      return { ...datos, enLinea: false }
    } catch {
      return {
        ventana: '2026-11-02 al 2026-11-15',
        origen: 'respaldo no disponible',
        columnas_csv: ['codigo_cliente', 'n_cuota', 'fecha_esperada', 'probabilidad'],
        estadisticas: {
          total_cuotas: 0,
          clientes_unicos: 0,
          probabilidad_media: 0,
          probabilidad_mediana: 0,
          probabilidad_p90: 0,
          umbral_top20: 0,
          prepagadas: 0,
        },
        registros: [],
        enLinea: false,
      }
    }
  }
}

export function csvDesdeRegistrosCuotas(registros) {
  const cols = ['codigo_cliente', 'n_cuota', 'fecha_esperada', 'probabilidad']
  const filas = [...registros].sort((a, b) => a.codigo_cliente.localeCompare(b.codigo_cliente) || Number(a.n_cuota) - Number(b.n_cuota))
  return [
    cols.join(','),
    ...filas.map((r) => `${r.codigo_cliente},${r.n_cuota},${r.fecha_esperada},${Number(r.probabilidad).toFixed(4)}`),
  ].join('\n') + '\n'
}

export async function obtenerPrevencionCuotas() {
  try {
    const datos = conDatosReales(await pedir('/api/prevencion-cuotas'))
    return { ...datos, enLinea: true }
  } catch {
    try {
      const datos = await pedir('/prevencion_cuotas.json')
      return { ...datos, enLinea: false }
    } catch {
      return {
        ventana: '2026-11-02 al 2026-11-15',
        origen: 'respaldo no disponible',
        estadisticas: {
          total_cuotas: 0,
          clientes_unicos: 0,
          sin_llamada: 0,
          porcentaje_sin_llamada: 0,
          por_accion: [],
        },
        registros: [],
        enLinea: false,
      }
    }
  }
}
