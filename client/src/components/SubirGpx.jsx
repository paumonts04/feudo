// Formulario para subir un GPX: lo lee, muestra la vista previa y lo guarda.
// onGuardada(ruta) recibe la fila guardada.
import { useState } from 'react'
import { useAuth } from '../context/useAuth'
import { calcularEstadisticas, leerGpx } from '../services/gpx'
import { guardarRuta } from '../services/rutaManager'
import { mensajeError } from '../utils/errores'
import { ChipsRuta } from './ChipsRuta'
import { MapaRuta } from './MapaRuta'

// Mismo límite que el CHECK de la tabla rutas.
const MAX_NOMBRE = 100

export function SubirGpx({ onGuardada }) {
  const { sesion } = useAuth()
  // GPX leído pero sin guardar: { archivo (File), datos }.
  const [pendiente, setPendiente] = useState(null)
  const [nombre, setNombre] = useState('')
  const [errorArchivo, setErrorArchivo] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [errorGuardar, setErrorGuardar] = useState('')

  async function alElegirArchivo(evento) {
    const archivo = evento.target.files[0]
    setErrorArchivo('')
    setErrorGuardar('')
    setPendiente(null)
    if (!archivo) return

    try {
      const gpx = leerGpx(await archivo.text())
      const datos = {
        ...gpx,
        // Sin <name>, se usa el nombre del archivo sin la extensión.
        nombre: (gpx.nombre ?? archivo.name.replace(/\.gpx$/i, '')).slice(0, MAX_NOMBRE),
        ...calcularEstadisticas(gpx.puntos),
      }
      setPendiente({ archivo, datos })
      setNombre(datos.nombre)
    } catch (e) {
      setErrorArchivo(mensajeError(e, 'leer el GPX'))
    }
  }

  const nombreValido = nombre.trim().length >= 1 && nombre.trim().length <= MAX_NOMBRE

  async function guardar(evento) {
    evento.preventDefault()
    if (!pendiente || !nombreValido || guardando) return

    setErrorGuardar('')
    setGuardando(true)
    const datos = { ...pendiente.datos, nombre: nombre.trim() }
    const { data, error } = await guardarRuta(sesion.user.id, pendiente.archivo, datos)
    setGuardando(false)

    if (error) {
      // Sin mensajeError: el mensaje original de Supabase se muestra tal cual, también
      // cuando es un rechazo de RLS de Storage.
      setErrorGuardar(`No se ha podido guardar la ruta: ${error.message}`)
      return
    }
    onGuardada(data)
  }

  return (
    <section className="tarjeta subir-gpx">
      <div className="formulario">
        <label htmlFor="archivo-gpx">Archivo GPX</label>
        <input id="archivo-gpx" type="file" accept=".gpx" onChange={alElegirArchivo} />
      </div>
      {errorArchivo && <p role="alert">{errorArchivo}</p>}
      {!pendiente && !errorArchivo && (
        <p>Elige un archivo GPX de una carrera para ver su recorrido antes de guardarlo.</p>
      )}

      {pendiente && (
        <>
          <ChipsRuta {...pendiente.datos} guardada={false} />
          <MapaRuta puntos={pendiente.datos.puntos} />
          <form className="formulario" onSubmit={guardar}>
            <label htmlFor="nombre-ruta">Nombre de la ruta</label>
            <input
              id="nombre-ruta"
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              maxLength={MAX_NOMBRE}
              required
            />
            <button type="submit" className="boton" disabled={!nombreValido || guardando}>
              {guardando ? 'Guardando...' : 'Guardar ruta'}
            </button>
            {errorGuardar && <p role="alert">{errorGuardar}</p>}
          </form>
        </>
      )}
    </section>
  )
}
