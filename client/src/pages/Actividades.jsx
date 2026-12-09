import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ChipsRuta } from '../components/ChipsRuta'
import { MapaRuta } from '../components/MapaRuta'
import { useAuth } from '../context/useAuth'
import { calcularEstadisticas, leerGpx } from '../services/gpx'
import { guardarRuta, listarRutas } from '../services/rutaManager'
import {
  formatearDesnivel,
  formatearDuracion,
  formatearKm,
  formatearKm2,
} from '../utils/formato'

// Mismo límite que el CHECK de la tabla rutas.
const MAX_NOMBRE = 100

// Formulario para subir un GPX: lo lee, muestra la vista previa y lo guarda.
// onGuardada(ruta) recibe la fila guardada.
function SubirGpx({ onGuardada }) {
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
      setErrorArchivo(`No se ha podido leer el GPX: ${e.message}`)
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

// Tarjeta de una actividad: miniatura del mapa y datos. Toda la tarjeta enlaza al detalle.
function TarjetaActividad({ ruta }) {
  // Fecha de la carrera si el GPX la tiene; si no, la de subida.
  const fecha = ruta.fecha_inicio ?? ruta.fecha_subida

  return (
    <Link to={`/actividades/${ruta.id}`} className="tarjeta-actividad">
      {/* Decorativa para lectores de pantalla: el enlace ya se describe con su texto */}
      <div className="miniatura" aria-hidden="true">
        {ruta.vista_previa ? (
          <MapaRuta
            puntos={ruta.vista_previa}
            territorio={ruta.area_m2 !== null}
            miniatura
          />
        ) : (
          <span className="miniatura-vacia">Sin vista previa</span>
        )}
      </div>
      <div className="tarjeta-actividad-cuerpo">
        <h3>{ruta.nombre}</h3>
        <time className="fecha" dateTime={fecha}>
          {new Date(fecha).toLocaleDateString('es-ES', { dateStyle: 'long' })}
        </time>
        <div className="chips">
          <span className="chip">{formatearKm(ruta.distancia_m)}</span>
          <span className="chip">Desnivel {formatearDesnivel(ruta.desnivel_m)}</span>
          <span className="chip">{formatearDuracion(ruta.duracion_s)}</span>
          <span className="chip">
            {ruta.area_m2 === null ? 'Sin territorio' : formatearKm2(ruta.area_m2)}
          </span>
        </div>
      </div>
    </Link>
  )
}

// Página de actividades: subir un GPX y lista de rutas guardadas con miniaturas.
export function Actividades() {
  const navigate = useNavigate()
  // Aviso que deja el detalle al volver tras borrar (por ejemplo, si falló el archivo).
  const avisoDetalle = useLocation().state?.aviso
  const [subiendo, setSubiendo] = useState(false)

  // Lista de rutas guardadas (sin puntos, con vista_previa).
  const [rutas, setRutas] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    // Evita actualizar el estado si la página se desmonta antes de la respuesta.
    let ignorar = false

    listarRutas().then(({ data, error }) => {
      if (ignorar) return
      if (error) setError(`No se han podido cargar tus actividades: ${error.message}`)
      else setRutas(data)
      setCargando(false)
    })

    return () => {
      ignorar = true
    }
  }, [])

  // Al guardar, se abre directamente el detalle de la ruta nueva.
  function alGuardar(ruta) {
    navigate(`/actividades/${ruta.id}`)
  }

  return (
    <div className="pagina-actividades">
      <div className="cabecera-pagina">
        <h2>Actividades</h2>
        <button
          type="button"
          className={subiendo ? 'boton boton-secundario' : 'boton'}
          onClick={() => setSubiendo((valor) => !valor)}
          aria-expanded={subiendo}
        >
          {subiendo ? 'Cancelar' : 'Subir GPX'}
        </button>
      </div>

      {avisoDetalle && <p role="alert">{avisoDetalle}</p>}
      {subiendo && <SubirGpx onGuardada={alGuardar} />}

      {cargando && <p>Cargando actividades...</p>}
      {error && <p role="alert">{error}</p>}
      {!cargando && !error && rutas.length === 0 && (
        <p>Todavía no has subido actividades</p>
      )}

      {rutas.length > 0 && (
        <ul className="cuadricula-actividades">
          {rutas.map((ruta) => (
            <li key={ruta.id}>
              <TarjetaActividad ruta={ruta} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
