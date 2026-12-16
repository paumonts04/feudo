import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ChipsRuta } from '../components/ChipsRuta'
import { MapaRuta } from '../components/MapaRuta'
import { borrarRuta, obtenerRuta } from '../services/rutaManager'

export function DetalleActividad() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [resultado, setResultado] = useState(null)
  const [borrando, setBorrando] = useState(false)
  const [errorBorrar, setErrorBorrar] = useState('')

  useEffect(() => {
    let ignorar = false

    const consulta = /^\d+$/.test(id)
      ? obtenerRuta(id)
      : Promise.resolve({ data: null, error: null })

    consulta.then(({ data, error }) => {
      if (!ignorar) setResultado({ id, ruta: data, error })
    })

    return () => {
      ignorar = true
    }
  }, [id])

  const cargando = resultado?.id !== id
  const ruta = cargando ? null : resultado.ruta

  async function borrar() {
    if (!window.confirm(`¿Borrar la actividad "${ruta.nombre}"?`)) return

    setErrorBorrar('')
    setBorrando(true)
    const { error, filaBorrada } = await borrarRuta(ruta)
    setBorrando(false)

    if (filaBorrada) {
      navigate('/actividades', { state: { aviso: error?.message } })
    } else {
      setErrorBorrar(error.message)
    }
  }

  const fecha = ruta && (ruta.fecha_inicio ?? ruta.fecha_subida)

  return (
    <div className="pagina-detalle">
      <Link to="/actividades" className="enlace-volver">
        Volver a actividades
      </Link>

      {cargando && <p>Cargando actividad...</p>}
      {!cargando && resultado.error && (
        <p role="alert">No se ha podido cargar la actividad: {resultado.error.message}</p>
      )}
      {!cargando && !resultado.error && !ruta && <p>No se ha encontrado la actividad</p>}

      {ruta && (
        <>
          <div className="cabecera-pagina">
            <div>
              <h2>{ruta.nombre}</h2>
              <time className="fecha" dateTime={fecha}>
                {new Date(fecha).toLocaleString('es-ES', {
                  dateStyle: 'full',
                  timeStyle: 'short',
                })}
              </time>
            </div>
            <button
              type="button"
              className="boton boton-peligro"
              onClick={borrar}
              disabled={borrando}
            >
              {borrando ? 'Borrando...' : 'Borrar actividad'}
            </button>
          </div>
          {errorBorrar && <p role="alert">{errorBorrar}</p>}

          <ChipsRuta
            distanciaM={ruta.distancia_m}
            desnivelM={ruta.desnivel_m}
            duracionS={ruta.duracion_s}
            areaM2={ruta.area_m2}
          />
          <MapaRuta puntos={ruta.puntos} territorio={ruta.area_m2 !== null} />
        </>
      )}
    </div>
  )
}
