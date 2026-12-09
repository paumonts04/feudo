import { useAuth } from '../context/useAuth'

// Etiqueta de un post o comentario oculto. RLS solo devuelve los ocultos a
// moderadores, admins y a su autor. Al autor (sin rol de moderación) se le
// explica que lo ha ocultado la moderación.
export function EtiquetaOculto({ oculto, usuarioId }) {
  const { perfil } = useAuth()
  if (!oculto) return null

  const esModeracion = perfil?.rol === 'MODERADOR' || perfil?.rol === 'ADMIN'
  const esPropio = usuarioId === perfil?.id

  return (
    <span className="etiqueta-oculto">
      {esPropio && !esModeracion ? 'Oculto por moderación' : 'Oculto'}
    </span>
  )
}
