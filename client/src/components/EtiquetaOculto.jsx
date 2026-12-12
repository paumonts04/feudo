// Etiqueta "Oculto" de un post o comentario. RLS solo devuelve los ocultos a
// moderadores, admins y a su autor. Al autor (sin rol de moderación) se le
// explica que lo ha ocultado la moderación.
import { useAuth } from '../context/useAuth'

export function EtiquetaOculto({ oculto, usuarioId }) {
  const { perfil, esModerador } = useAuth()
  if (!oculto) return null

  const esPropio = usuarioId === perfil?.id

  return (
    <span className="etiqueta-oculto">
      {esPropio && !esModerador ? 'Oculto por moderación' : 'Oculto'}
    </span>
  )
}
