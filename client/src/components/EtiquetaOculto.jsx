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
