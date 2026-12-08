import { useState } from 'react'
import { cambiarVisibilidadPost } from '../services/forumManager'
import { BotonMeGusta } from './BotonMeGusta'
import { BotonModeracion } from './BotonModeracion'
import { Comentarios } from './Comentarios'

// Tarjeta de un post: autor, fecha, contenido, me gusta, comentarios y moderación.
export function PostCard({ post }) {
  // Estado local para que la etiqueta "Oculto" cambie al moderar sin recargar.
  const [oculto, setOculto] = useState(post.oculto)

  async function moderar(nuevoValor) {
    const { error } = await cambiarVisibilidadPost(post.id, nuevoValor)
    if (!error) setOculto(nuevoValor)
    return { error }
  }

  return (
    <article className="tarjeta">
      <p className="tarjeta-cabecera">
        <strong>{post.autor?.nombre ?? 'Usuario desconocido'}</strong>{' '}
        <time className="fecha" dateTime={post.fecha}>
          {new Date(post.fecha).toLocaleString('es-ES')}
        </time>{' '}
        {/* Solo lo ven moderadores y admins: RLS no devuelve los ocultos al resto */}
        {oculto && <span className="etiqueta-oculto">Oculto</span>}
      </p>
      <p className="contenido-post">{post.contenido}</p>

      <div className="tarjeta-acciones">
        <BotonMeGusta postId={post.id} meGustaIniciales={post.me_gusta} />
        <BotonModeracion oculto={oculto} onCambiar={moderar} />
      </div>
      {/* comentarios(count) llega como [{ count: N }] */}
      <Comentarios postId={post.id} totalInicial={post.comentarios?.[0]?.count} />
    </article>
  )
}
