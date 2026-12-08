import { BotonMeGusta } from './BotonMeGusta'
import { Comentarios } from './Comentarios'

// Tarjeta de un post: autor, fecha, contenido, me gusta y comentarios.
export function PostCard({ post }) {
  return (
    <article className="tarjeta">
      <p>
        <strong>{post.autor?.nombre ?? 'Usuario desconocido'}</strong>{' '}
        <time dateTime={post.fecha}>
          {new Date(post.fecha).toLocaleString('es-ES')}
        </time>{' '}
        {/* Solo lo ven moderadores y admins: RLS no devuelve los ocultos al resto */}
        {post.oculto && <span className="etiqueta-oculto">Oculto</span>}
      </p>
      <p className="contenido-post">{post.contenido}</p>

      <BotonMeGusta postId={post.id} meGustaIniciales={post.me_gusta} />
      {/* comentarios(count) llega como [{ count: N }] */}
      <Comentarios postId={post.id} totalInicial={post.comentarios?.[0]?.count} />
    </article>
  )
}
