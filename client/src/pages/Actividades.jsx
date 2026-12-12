// Página de actividades: subir un GPX y lista de rutas guardadas con miniaturas.
import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { SubirGpx } from '../components/SubirGpx'
import { TarjetaActividad } from '../components/TarjetaActividad'
import { listarRutas } from '../services/rutaManager'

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
