const RADIO_TIERRA_M = 6371000

function hijo(elemento, nombre) {
  for (const h of elemento.children) {
    if (h.localName === nombre) return h
  }
  return null
}

function buscarTodos(documento, nombre) {
  return Array.from(documento.getElementsByTagNameNS('*', nombre))
}

function leerNombre(documento) {
  for (const padre of ['trk', 'rte', 'metadata']) {
    const elemento = buscarTodos(documento, padre)[0]
    const nombre = elemento && hijo(elemento, 'name')?.textContent.trim()
    if (nombre) return nombre
  }
  return null
}

export function leerGpx(texto) {
  const documento = new DOMParser().parseFromString(texto, 'application/xml')
  if (documento.getElementsByTagName('parsererror').length > 0) {
    throw new Error('El archivo no es un XML válido')
  }

  let elementos = buscarTodos(documento, 'trkpt')
  if (elementos.length === 0) elementos = buscarTodos(documento, 'rtept')

  const puntos = []
  const tiempos = []
  for (const elemento of elementos) {
    const lat = parseFloat(elemento.getAttribute('lat'))
    const lon = parseFloat(elemento.getAttribute('lon'))
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue

    const ele = parseFloat(hijo(elemento, 'ele')?.textContent)
    puntos.push([lat, lon, Number.isFinite(ele) ? ele : null])

    const tiempo = Date.parse(hijo(elemento, 'time')?.textContent ?? '')
    if (Number.isFinite(tiempo)) tiempos.push(tiempo)
  }

  if (puntos.length === 0) {
    throw new Error('El archivo no contiene puntos de ruta')
  }

  const fechaInicio = tiempos.length > 0 ? new Date(tiempos[0]).toISOString() : null
  const duracionS =
    tiempos.length >= 2
      ? Math.round((tiempos[tiempos.length - 1] - tiempos[0]) / 1000)
      : null

  return { nombre: leerNombre(documento), puntos, fechaInicio, duracionS }
}

export function distanciaHaversine(a, b) {
  const rad = (grados) => (grados * Math.PI) / 180
  const dLat = rad(b[0] - a[0])
  const dLon = rad(b[1] - a[1])
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLon / 2) ** 2
  return 2 * RADIO_TIERRA_M * Math.asin(Math.sqrt(h))
}

export function simplificarPuntos(puntos, maximo = 100) {
  if (puntos.length <= maximo) return puntos
  const paso = Math.ceil(puntos.length / maximo)
  const resultado = puntos.filter((_, i) => i % paso === 0)
  const ultimo = puntos[puntos.length - 1]
  if (resultado[resultado.length - 1] !== ultimo) resultado.push(ultimo)
  return resultado
}

export function calcularEstadisticas(puntos) {
  let distanciaM = 0
  let desnivelM = 0
  let hayAltitudes = false

  for (let i = 1; i < puntos.length; i++) {
    const anterior = puntos[i - 1]
    const actual = puntos[i]
    distanciaM += distanciaHaversine(anterior, actual)

    if (anterior[2] !== null && actual[2] !== null) {
      hayAltitudes = true
      if (actual[2] > anterior[2]) desnivelM += actual[2] - anterior[2]
    }
  }

  return { distanciaM, desnivelM: hayAltitudes ? desnivelM : null }
}
