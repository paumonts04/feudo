import { useState } from 'react'
import { borrarPost, cambiarVisibilidadPost } from '../services/forumManager'
import { AccionesContenido } from './AccionesContenido'
import { BotonMeGusta } from './BotonMeGusta'
import { Comentarios } from './Comentarios'

// Tarjeta de un post: autor, fecha, contenido, me gusta, comentarios y menú de acciones.
// onBorrado(postId) avisa a la lista para quitar el post.
export function PostCard({ post, onBorrado }) {
  // Estado local para que la etiqueta "Oculto" y el menú cambien sin recargar.
  const [oculto, setOculto] = useState(post.oculto)
  const [autor, setAutor] = useState(post.autor)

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

  function alCambiarBaneo(baneado) {
    setAutor((anterior) => ({ ...anterior, baneado }))
  }

  return (
    <article className="tarjeta">
      <div className="tarjeta-cabecera">
        <strong>{autor?.nombre ?? 'Usuario desconocido'}</strong>
        <time className="fecha" dateTime={post.fecha}>
          {new Date(post.fecha).toLocaleString('es-ES')}
        </time>
        {/* Solo lo ven moderadores y admins: RLS no devuelve los ocultos al resto */}
        {oculto && <span className="etiqueta-oculto">Oculto</span>}
        <AccionesContenido
          elemento={{ ...post, oculto, autor }}
          esPost
          onBorrar={borrar}
          onCambiarVisibilidad={cambiarVisibilidad}
          onBaneoCambiado={alCambiarBaneo}
        />
      </div>
      <p className="contenido-post">{post.contenido}</p>

      <div className="tarjeta-acciones">
        <BotonMeGusta postId={post.id} meGustaIniciales={post.me_gusta} />
      </div>
      {/* comentarios(count) llega como [{ count: N }] */}
      <Comentarios postId={post.id} totalInicial={post.comentarios?.[0]?.count} />
    </article>
  )
}
