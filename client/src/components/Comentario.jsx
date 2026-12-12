// Un comentario de la lista: cabecera (autor, fecha, etiqueta de oculto y menú de
// acciones) y texto. Las llamadas las hace Comentarios, que mantiene la lista.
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
        {/* RLS solo devuelve los ocultos a moderadores, admins y a su autor */}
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
