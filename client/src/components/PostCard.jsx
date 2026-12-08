// Tarjeta de un post: autor, fecha y contenido.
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
    </article>
  )
}
