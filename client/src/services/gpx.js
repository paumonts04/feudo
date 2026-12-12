// Lectura de archivos GPX y cálculos sobre sus puntos.
// Funciones puras y sin dependencias: un GPX es un XML que el navegador lee con DOMParser.

// Radio medio de la Tierra en metros (fórmula de Haversine).
const RADIO_TIERRA_M = 6371000

// Hijo directo de un elemento por nombre local (ignora el espacio de nombres del GPX).
function hijo(elemento, nombre) {
  for (const h of elemento.children) {
    if (h.localName === nombre) return h
  }
  return null
}

// Busca todos los elementos con ese nombre local, en cualquier espacio de nombres.
function buscarTodos(documento, nombre) {
  return Array.from(documento.getElementsByTagNameNS('*', nombre))
}

// Nombre de la ruta: el del track, el de la ruta alternativa o el de los metadatos.
function leerNombre(documento) {
  for (const padre of ['trk', 'rte', 'metadata']) {
    const elemento = buscarTodos(documento, padre)[0]
    const nombre = elemento && hijo(elemento, 'name')?.textContent.trim()
    if (nombre) return nombre
  }
  return null
}

// Convierte el texto de un GPX en { nombre, puntos, fechaInicio, duracionS }.
// puntos: [[lat, lon, ele|null], ...]. Lanza un Error si el archivo no sirve.
export function leerGpx(texto) {
  const documento = new DOMParser().parseFromString(texto, 'application/xml')
  if (documento.getElementsByTagName('parsererror').length > 0) {
    throw new Error('El archivo no es un XML válido')
  }

  // Puntos de track; si no hay, los de una ruta (rte).
  let elementos = buscarTodos(documento, 'trkpt')
  if (elementos.length === 0) elementos = buscarTodos(documento, 'rtept')

  const puntos = []
  const tiempos = []
  for (const elemento of elementos) {
    const lat = parseFloat(elemento.getAttribute('lat'))
    const lon = parseFloat(elemento.getAttribute('lon'))
    // Se descartan los puntos sin coordenadas válidas.
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue

    const ele = parseFloat(hijo(elemento, 'ele')?.textContent)
    puntos.push([lat, lon, Number.isFinite(ele) ? ele : null])

    const tiempo = Date.parse(hijo(elemento, 'time')?.textContent ?? '')
    if (Number.isFinite(tiempo)) tiempos.push(tiempo)
  }

  if (puntos.length === 0) {
    throw new Error('El archivo no contiene puntos de ruta')
  }

  // Duración entre el primer y el último punto con hora.
  const fechaInicio = tiempos.length > 0 ? new Date(tiempos[0]).toISOString() : null
  const duracionS =
    tiempos.length >= 2
      ? Math.round((tiempos[tiempos.length - 1] - tiempos[0]) / 1000)
      : null

  return { nombre: leerNombre(documento), puntos, fechaInicio, duracionS }
}

// Distancia en metros entre dos puntos [lat, lon, ...] (fórmula de Haversine).
export function distanciaHaversine(a, b) {
  const rad = (grados) => (grados * Math.PI) / 180
  const dLat = rad(b[0] - a[0])
  const dLon = rad(b[1] - a[1])
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLon / 2) ** 2
  return 2 * RADIO_TIERRA_M * Math.asin(Math.sqrt(h))
}

// Versión reducida de una ruta para las miniaturas: como mucho unos "maximo" puntos,
// tomando 1 de cada N y conservando siempre el primero y el último.
export function simplificarPuntos(puntos, maximo = 100) {
  if (puntos.length <= maximo) return puntos
  const paso = Math.ceil(puntos.length / maximo)
  const resultado = puntos.filter((_, i) => i % paso === 0)
  const ultimo = puntos[puntos.length - 1]
  if (resultado[resultado.length - 1] !== ultimo) resultado.push(ultimo)
  return resultado
}

// Distancia total y desnivel positivo (suma de subidas; null si no hay altitudes).
export function calcularEstadisticas(puntos) {
  let distanciaM = 0
  let desnivelM = 0
  let hayAltitudes = false

  for (let i = 1; i < puntos.length; i++) {
    const anterior = puntos[i - 1]
    const actual = puntos[i]
    distanciaM += distanciaHaversine(anterior, actual)

    // Solo cuentan los tramos con altitud en ambos extremos.
    if (anterior[2] !== null && actual[2] !== null) {
      hayAltitudes = true
      if (actual[2] > anterior[2]) desnivelM += actual[2] - anterior[2]
    }
  }

  return { distanciaM, desnivelM: hayAltitudes ? desnivelM : null }
}
