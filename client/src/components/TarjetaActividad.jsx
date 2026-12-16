import { Link } from 'react-router-dom'
import { ChipsRuta } from './ChipsRuta'
import { MapaRuta } from './MapaRuta'

export function TarjetaActividad({ ruta }) {
  const fecha = ruta.fecha_inicio ?? ruta.fecha_subida

  return (
    <Link to={`/actividades/${ruta.id}`} className="tarjeta-actividad">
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
        <ChipsRuta
          distanciaM={ruta.distancia_m}
          desnivelM={ruta.desnivel_m}
          duracionS={ruta.duracion_s}
          areaM2={ruta.area_m2}
          compacta
        />
      </div>
    </Link>
  )
}
