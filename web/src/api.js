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

export async function preguntarACompa(texto) {
  return pedir('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ texto }),
  })
}

export async function simular({ cupo, critico, bateriaDias, aplicar = false }, enLinea) {
  if (enLinea) {
    return pedir('/api/simular', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cupo, critico, bateria_dias: bateriaDias, aplicar }),
    })
  }
  const datos = await cargarDemo()
  const clave = String(Math.round(cupo * 100))
  return { actual: datos.resumen, simulado: datos.simulaciones_cupo[clave] ?? datos.resumen, aplicado: false }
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
