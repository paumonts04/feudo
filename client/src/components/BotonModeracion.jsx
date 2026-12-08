import { useState } from 'react'
import { useAuth } from '../context/useAuth'

// Botón para ocultar o mostrar un post o comentario. Reutilizable:
// onCambiar(nuevoValor) hace la llamada y devuelve { error }.
// Ocultarlo al resto es solo experiencia de usuario: la función SQL comprueba el rol.
export function BotonModeracion({ oculto, onCambiar }) {
  const { perfil } = useAuth()
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')

  if (perfil?.rol !== 'MODERADOR' && perfil?.rol !== 'ADMIN') return null

  async function cambiar() {
    setError('')
    setEnviando(true)
    const { error } = await onCambiar(!oculto)
    setEnviando(false)
    // La función SQL lanza sus mensajes en español.
    if (error) setError(error.message)
  }

  return (
    <>
      <button
        type="button"
        className="boton boton-secundario boton-pequeno"
        onClick={cambiar}
        disabled={enviando}
      >
        {oculto ? 'Mostrar' : 'Ocultar'}
      </button>
      {error && <p role="alert">{error}</p>}
    </>
  )
}
