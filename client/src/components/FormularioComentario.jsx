// Formulario para comentar un post. Avisa al padre con onComentado(comentario).
// El texto lo guarda el padre (texto y onCambiarTexto) para no perder el borrador
// al plegar y desplegar los comentarios.
import { useState } from 'react'
import { crearComentario } from '../services/forumManager'
import { mensajeError } from '../utils/errores'

// Mismo límite que el CHECK de la tabla comentarios.
const MAX_CARACTERES = 1000

export function FormularioComentario({ postId, texto, onCambiarTexto, onComentado }) {
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')

  const vacio = texto.trim() === ''

  async function comentar(evento) {
    evento.preventDefault()
    if (vacio || enviando) return

    setError('')
    setEnviando(true)
    const { data, error } = await crearComentario(postId, texto.trim())
    setEnviando(false)

    if (error) {
      setError(mensajeError(error, 'comentar'))
      return
    }

    onCambiarTexto('')
    onComentado(data)
  }

  const idCampo = `nuevo-comentario-${postId}`

  return (
    <form className="formulario" onSubmit={comentar}>
      <label htmlFor={idCampo}>Nuevo comentario</label>
      <textarea
        id={idCampo}
        value={texto}
        onChange={(e) => onCambiarTexto(e.target.value)}
        maxLength={MAX_CARACTERES}
        rows={2}
      />
      <p className="contador">
        {texto.length}/{MAX_CARACTERES}
      </p>
      <button type="submit" className="boton" disabled={vacio || enviando}>
        {enviando ? 'Comentando...' : 'Comentar'}
      </button>
      {error && <p role="alert">{error}</p>}
    </form>
  )
}
