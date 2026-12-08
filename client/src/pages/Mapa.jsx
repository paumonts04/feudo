import { useEffect, useState } from 'react'
import { MapaRuta } from '../components/MapaRuta'
import { useAuth } from '../context/useAuth'
import { calcularEstadisticas, leerGpx } from '../services/gpx'
import { borrarRuta, guardarRuta, listarRutas, obtenerPuntos } from '../services/rutaManager'

// Mismo límite que el CHECK de la tabla rutas.
const MAX_NOMBRE = 100

// Formateo común para la ruta mostrada y para la lista.
function formatearKm(metros) {
  return `${(metros / 1000).toFixed(2)} km`
}

function formatearDesnivel(metros) {
  return metros === null ? '—' : `${Math.round(metros)} m`
}

// Duración en segundos como h:mm:ss.
function formatearDuracion(segundos) {
  if (segundos === null) return '—'
  const h = Math.floor(segundos / 3600)
  const m = Math.floor((segundos % 3600) / 60)
  const s = segundos % 60
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

// Línea de datos de una ruta: distancia, desnivel y duración.
function DatosRuta({ distanciaM, desnivelM, duracionS }) {
  return (
    <>
      <span className="chip">Distancia: {formatearKm(distanciaM)}</span>
      <span className="chip">Desnivel: {formatearDesnivel(desnivelM)}</span>
      <span className="chip">Duración: {formatearDuracion(duracionS)}</span>
    </>
  )
}

// Territorio de una ruta guardada. area_m2 lo calcula la base de datos y es
// null si la ruta no está cerrada.
function formatearTerritorio(areaM2) {
  if (areaM2 === null) return 'Sin territorio: la ruta no está cerrada'
  return `Territorio: ${(areaM2 / 1e6).toFixed(3)} km² (${Math.round(areaM2 / 1e4)} ha)`
}

// Datos de una fila de rutas en el formato de la ruta mostrada (sin puntos).
function datosDeFila(fila) {
  return {
    nombre: fila.nombre,
    distanciaM: fila.distancia_m,
    desnivelM: fila.desnivel_m,
    duracionS: fila.duracion_s,
    areaM2: fila.area_m2,
    guardada: true,
  }
}

// Página del mapa: leer un GPX, guardarlo y gestionar las rutas guardadas.
export function Mapa() {
  const { sesion } = useAuth()

  // Ruta que se ve en el mapa: { nombre, puntos, distanciaM, desnivelM, duracionS },
  // y si está guardada, además { areaM2, guardada: true }.
  const [rutaMostrada, setRutaMostrada] = useState(null)
  // GPX leído pero sin guardar: { archivo (File), datos }.
  const [pendiente, setPendiente] = useState(null)
  const [nombre, setNombre] = useState('')
  const [errorArchivo, setErrorArchivo] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [errorGuardar, setErrorGuardar] = useState('')
  const [mensaje, setMensaje] = useState('')

  // Lista de rutas guardadas (sin puntos).
  const [rutas, setRutas] = useState([])
  const [cargandoRutas, setCargandoRutas] = useState(true)
  const [errorRutas, setErrorRutas] = useState('')
  // Ruta con una acción en curso (ver o borrar) y error de esas acciones.
  const [rutaOcupada, setRutaOcupada] = useState(null)
  const [errorAccion, setErrorAccion] = useState('')

  useEffect(() => {
    // Evita actualizar el estado si la página se desmonta antes de la respuesta.
    let ignorar = false

    listarRutas().then(({ data, error }) => {
      if (ignorar) return
      if (error) setErrorRutas(`No se han podido cargar tus rutas: ${error.message}`)
      else setRutas(data)
      setCargandoRutas(false)
    })

    return () => {
      ignorar = true
    }
  }, [])

  async function alElegirArchivo(evento) {
    const archivo = evento.target.files[0]
    setErrorArchivo('')
    setErrorGuardar('')
    setMensaje('')
    setPendiente(null)
    setRutaMostrada(null)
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
      setRutaMostrada(datos)
    } catch (e) {
      setErrorArchivo(`No se ha podido leer el GPX: ${e.message}`)
    }
  }

  const nombreValido = nombre.trim().length >= 1 && nombre.trim().length <= MAX_NOMBRE

  async function guardar(evento) {
    evento.preventDefault()
    if (!pendiente || !nombreValido || guardando) return

    setErrorGuardar('')
    setMensaje('')
    setGuardando(true)
    const datos = { ...pendiente.datos, nombre: nombre.trim() }
    const { data, error } = await guardarRuta(sesion.user.id, pendiente.archivo, datos)
    setGuardando(false)

    if (error) {
      setErrorGuardar(`No se ha podido guardar la ruta: ${error.message}`)
      return
    }

    // Ya guardada: se quita el formulario para no guardarla dos veces.
    // El territorio viene en la fila devuelta, calculado por la base de datos.
    setPendiente(null)
    setRutaMostrada({ ...datosDeFila(data), puntos: datos.puntos })
    setRutas((lista) => [data, ...lista])
    setMensaje('Ruta guardada')
  }

  // Carga los puntos de una ruta guardada y la muestra en el mapa.
  async function ver(ruta) {
    setErrorAccion('')
    setMensaje('')
    setRutaOcupada(ruta.id)
    const { data, error } = await obtenerPuntos(ruta.id)
    setRutaOcupada(null)

    if (error) {
      setErrorAccion(`No se ha podido cargar la ruta: ${error.message}`)
      return
    }
    setPendiente(null)
    setRutaMostrada({ ...datosDeFila(ruta), puntos: data })
  }

  async function borrar(ruta) {
    if (!window.confirm(`¿Borrar la ruta "${ruta.nombre}"?`)) return

    setErrorAccion('')
    setMensaje('')
    setRutaOcupada(ruta.id)
    const { error, filaBorrada } = await borrarRuta(ruta)
    setRutaOcupada(null)

    if (filaBorrada) setRutas((lista) => lista.filter((r) => r.id !== ruta.id))
    if (error) setErrorAccion(error.message)
  }

  return (
    <div className="pagina-mapa">
      <h2>Mapa</h2>
      <div className="formulario">
        <label htmlFor="archivo-gpx">Archivo GPX</label>
        <input id="archivo-gpx" type="file" accept=".gpx" onChange={alElegirArchivo} />
      </div>

      {errorArchivo && <p role="alert">{errorArchivo}</p>}
      {!rutaMostrada && !errorArchivo && (
        <p>Elige un archivo GPX de una carrera para ver su recorrido en el mapa, o abre una de tus rutas.</p>
      )}

      {pendiente && (
        <form className="tarjeta formulario" onSubmit={guardar}>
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
      )}
      {mensaje && <p role="status" className="aviso-exito">{mensaje}</p>}

      {rutaMostrada && (
        <>
          <h3>{rutaMostrada.nombre}</h3>
          <div className="chips">
            <DatosRuta {...rutaMostrada} />
            <span className="chip">
              {rutaMostrada.guardada
                ? formatearTerritorio(rutaMostrada.areaM2)
                : 'El territorio se calcula al guardar la ruta'}
            </span>
          </div>
          <MapaRuta
            puntos={rutaMostrada.puntos}
            territorio={rutaMostrada.guardada && rutaMostrada.areaM2 !== null}
          />
        </>
      )}

      <h3>Mis rutas</h3>
      {cargandoRutas && <p>Cargando rutas...</p>}
      {errorRutas && <p role="alert">{errorRutas}</p>}
      {errorAccion && <p role="alert">{errorAccion}</p>}
      {!cargandoRutas && !errorRutas && rutas.length === 0 && (
        <p>Todavía no has guardado rutas</p>
      )}

      {rutas.map((ruta) => (
        <article key={ruta.id} className="tarjeta">
          <p className="tarjeta-cabecera">
            <strong>{ruta.nombre}</strong>{' '}
            {/* Fecha de la carrera si el GPX la tiene; si no, la de subida */}
            <time className="fecha" dateTime={ruta.fecha_inicio ?? ruta.fecha_subida}>
              {new Date(ruta.fecha_inicio ?? ruta.fecha_subida).toLocaleString('es-ES')}
            </time>
          </p>
          <div className="chips">
            <DatosRuta
              distanciaM={ruta.distancia_m}
              desnivelM={ruta.desnivel_m}
              duracionS={ruta.duracion_s}
            />
            <span className="chip">{formatearTerritorio(ruta.area_m2)}</span>
          </div>
          <div className="tarjeta-acciones">
            <button
              type="button"
              className="boton boton-secundario boton-pequeno"
              onClick={() => ver(ruta)}
              disabled={rutaOcupada === ruta.id}
            >
              Ver
            </button>
            <button
              type="button"
              className="boton boton-peligro boton-pequeno"
              onClick={() => borrar(ruta)}
              disabled={rutaOcupada === ruta.id}
            >
              Borrar
            </button>
          </div>
        </article>
      ))}
    </div>
  )
}
