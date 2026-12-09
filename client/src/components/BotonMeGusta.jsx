import { useState } from 'react'
import { useAuth } from '../context/useAuth'
import { darMeGusta, quitarMeGusta } from '../services/forumManager'

// Botón de me gusta de un post: contador y estado del usuario actual.
export function BotonMeGusta({ postId, meGustaIniciales }) {
  const { sesion, perfil } = useAuth()
  const usuarioId = sesion?.user.id
  const [meGusta, setMeGusta] = useState(meGustaIniciales ?? [])
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')

  const total = meGusta.length
  const leDiste = meGusta.some((m) => m.usuario_id === usuarioId)

  async function alternar() {
    setError('')
    setEnviando(true)

    if (leDiste) {
      const { data, error } = await quitarMeGusta(postId, usuarioId)
      setEnviando(false)
      // Cero filas borradas: RLS no lo ha permitido (por ejemplo, por baneo).
      if (error || data.length === 0) {
        setError('No se ha podido quitar el me gusta')
        return
      }
      setMeGusta((lista) => lista.filter((m) => m.usuario_id !== usuarioId))
    } else {
      const { error } = await darMeGusta(postId)
      setEnviando(false)
      // 23505 = clave duplicada: el unique (post_id, usuario_id) indica que ese me gusta
      // ya existía (desde otra pestaña o por un doble clic). No es un error para el
      // usuario: se marca como dado igual que si la inserción hubiera ido bien.
      if (error && error.code !== '23505') {
        setError(
          error.message.includes('row-level security')
            ? 'No tienes permiso para dar me gusta'
            : `No se ha podido dar me gusta: ${error.message}`,
        )
        return
      }
      setMeGusta((lista) => [...lista, { usuario_id: usuarioId }])
    }
  }

  return (
    <>
      <button
        type="button"
        className="boton-me-gusta"
        onClick={alternar}
        // Solo experiencia de usuario: RLS ya lo impide a los baneados.
        disabled={enviando || !usuarioId || perfil?.baneado}
        aria-pressed={leDiste}
        aria-label={`${leDiste ? 'Quitar me gusta' : 'Me gusta'} (${total})`}
      >
        {leDiste ? '♥' : '♡'} {total}
      </button>
      {error && <p role="alert">{error}</p>}
    </>
  )
}
