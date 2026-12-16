import { useState } from 'react'
import { useAuth } from '../context/useAuth'
import { darMeGusta, quitarMeGusta } from '../services/forumManager'
import { mensajeError } from '../utils/errores'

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
      if (error || data.length === 0) {
        setError('No se ha podido quitar el me gusta')
        return
      }
      setMeGusta((lista) => lista.filter((m) => m.usuario_id !== usuarioId))
    } else {
      const { error } = await darMeGusta(postId)
      setEnviando(false)
      if (error && error.code !== '23505') {
        setError(mensajeError(error, 'dar me gusta'))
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
