import { AccionesContenido } from './AccionesContenido'
import { EtiquetaOculto } from './EtiquetaOculto'

export function Comentario({ comentario, onBorrar, onCambiarVisibilidad, onBaneoCambiado }) {
  return (
    <div className="comentario">
      <div className="tarjeta-cabecera">
        <strong>{comentario.autor?.nombre ?? 'Usuario desconocido'}</strong>
        <time className="fecha" dateTime={comentario.fecha}>
          {new Date(comentario.fecha).toLocaleString('es-ES')}
        </time>
        <EtiquetaOculto oculto={comentario.oculto} usuarioId={comentario.usuario_id} />
        <AccionesContenido
          elemento={comentario}
          onBorrar={onBorrar}
          onCambiarVisibilidad={onCambiarVisibilidad}
          onBaneoCambiado={onBaneoCambiado}
        />
      </div>
      <p className="contenido-post">{comentario.texto}</p>
    </div>
  )
}
