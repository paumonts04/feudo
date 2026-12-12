// Formulario para publicar un post. Avisa al padre con onPublicado(post).
import { useState } from 'react'
import { crearPost } from '../services/forumManager'
import { mensajeError } from '../utils/errores'

// Mismo límite que el CHECK de la tabla posts.
const MAX_CARACTERES = 2000

export function CrearPost({ onPublicado }) {
  const [contenido, setContenido] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')

  const vacio = contenido.trim() === ''

  async function publicar(evento) {
    evento.preventDefault()
    if (vacio || enviando) return

    setError('')
    setEnviando(true)
    const { data, error } = await crearPost(contenido.trim())
    setEnviando(false)

    if (error) {
      setError(mensajeError(error, 'publicar'))
      return
    }

    setContenido('')
    onPublicado(data)
  }

  return (
    <form className="tarjeta formulario" onSubmit={publicar}>
      <label htmlFor="nuevo-post">Nueva publicación</label>
      <textarea
        id="nuevo-post"
        value={contenido}
        onChange={(e) => setContenido(e.target.value)}
        maxLength={MAX_CARACTERES}
        rows={4}
      />
      <p className="contador">
        {contenido.length}/{MAX_CARACTERES}
      </p>
      <button type="submit" className="boton" disabled={vacio || enviando}>
        {enviando ? 'Publicando...' : 'Publicar'}
      </button>
      {error && <p role="alert">{error}</p>}
    </form>
  )
}
