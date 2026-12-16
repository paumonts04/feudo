import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { SubirGpx } from '../components/SubirGpx'
import { TarjetaActividad } from '../components/TarjetaActividad'
import { listarRutas } from '../services/rutaManager'

export function Actividades() {
  const navigate = useNavigate()
  const avisoDetalle = useLocation().state?.aviso
  const [subiendo, setSubiendo] = useState(false)

  const [rutas, setRutas] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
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
