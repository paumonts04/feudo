import { useState } from 'react'
import { MapaRuta } from '../components/MapaRuta'
import { calcularEstadisticas, leerGpx } from '../services/gpx'

// Duración en segundos como h:mm:ss.
function formatearDuracion(segundos) {
  const h = Math.floor(segundos / 3600)
  const m = Math.floor((segundos % 3600) / 60)
  const s = segundos % 60
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

// Página del mapa: muestra un GPX elegido por el usuario (todavía no se guarda).
export function Mapa() {
  const [ruta, setRuta] = useState(null)
  const [error, setError] = useState('')

  async function alElegirArchivo(evento) {
    const archivo = evento.target.files[0]
    setError('')
    setRuta(null)
    if (!archivo) return

    try {
      const gpx = leerGpx(await archivo.text())
      setRuta({
        ...gpx,
        // Sin <name>, se usa el nombre del archivo sin la extensión.
        nombre: gpx.nombre ?? archivo.name.replace(/\.gpx$/i, ''),
        ...calcularEstadisticas(gpx.puntos),
      })
    } catch (e) {
      setError(`No se ha podido leer el GPX: ${e.message}`)
    }
  }

  return (
    <>
      <h2>Mapa</h2>
      <label htmlFor="archivo-gpx">Archivo GPX</label>{' '}
      <input id="archivo-gpx" type="file" accept=".gpx" onChange={alElegirArchivo} />

      {error && <p role="alert">{error}</p>}
      {!ruta && !error && (
        <p>Elige un archivo GPX de una carrera para ver su recorrido en el mapa.</p>
      )}

      {ruta && (
        <>
          <h3>{ruta.nombre}</h3>
          <p>
            Distancia: {(ruta.distanciaM / 1000).toFixed(2)} km · Desnivel:{' '}
            {ruta.desnivelM === null ? '—' : `${Math.round(ruta.desnivelM)} m`} ·
            Duración: {ruta.duracionS === null ? '—' : formatearDuracion(ruta.duracionS)}
          </p>
          <MapaRuta puntos={ruta.puntos} />
        </>
      )}
    </>
  )
}
