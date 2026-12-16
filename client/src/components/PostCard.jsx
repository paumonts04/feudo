import { useState } from 'react'
import { borrarPost, cambiarVisibilidadPost } from '../services/forumManager'
import { AccionesContenido } from './AccionesContenido'
import { BotonMeGusta } from './BotonMeGusta'
import { Comentarios } from './Comentarios'
import { EtiquetaOculto } from './EtiquetaOculto'

export function PostCard({ post, onBorrado, onBaneoCambiado }) {
  const [oculto, setOculto] = useState(post.oculto)

  async function cambiarVisibilidad(nuevoValor) {
    const { error } = await cambiarVisibilidadPost(post.id, nuevoValor)
    if (!error) setOculto(nuevoValor)
    return { error }
  }

  async function borrar() {
    const { error } = await borrarPost(post.id)
    if (!error) onBorrado(post.id)
    return { error }
  }

  return (
    <article className="tarjeta">
      <div className="tarjeta-cabecera">
        <strong>{post.autor?.nombre ?? 'Usuario desconocido'}</strong>
        <time className="fecha" dateTime={post.fecha}>
          {new Date(post.fecha).toLocaleString('es-ES')}
        </time>
        <EtiquetaOculto oculto={oculto} usuarioId={post.usuario_id} />
        <AccionesContenido
          elemento={{ ...post, oculto }}
          esPost
          onBorrar={borrar}
          onCambiarVisibilidad={cambiarVisibilidad}
          onBaneoCambiado={(baneado) => onBaneoCambiado(post.autor.id, baneado)}
        />
      </div>
      <p className="contenido-post">{post.contenido}</p>

      <div className="tarjeta-acciones">
        <BotonMeGusta postId={post.id} meGustaIniciales={post.me_gusta} />
      </div>
      <Comentarios postId={post.id} totalInicial={post.comentarios?.[0]?.count} />
    </article>
  )
}
