// CommentList del diagrama: comentarios de un post, cargados al abrirlos, con el
// formulario para comentar. Mantiene la lista y el total al comentar, borrar y moderar.
import { useEffect, useState } from 'react'
import { useAuth } from '../context/useAuth'
import {
  borrarComentario,
  cambiarVisibilidadComentario,
  obtenerComentarios,
} from '../services/forumManager'
import { Comentario } from './Comentario'
import { FormularioComentario } from './FormularioComentario'

export function Comentarios({ postId, totalInicial }) {
  const { perfil } = useAuth()
  const [abierto, setAbierto] = useState(false)
  const [total, setTotal] = useState(totalInicial ?? 0)
  // null = todavía no cargados.
  const [comentarios, setComentarios] = useState(null)
  const [errorCarga, setErrorCarga] = useState('')
  // Texto del formulario: aquí y no en el formulario para conservarlo al plegar.
  const [borrador, setBorrador] = useState('')

  // Carga los comentarios la primera vez que se abren.
  useEffect(() => {
    if (!abierto || comentarios !== null) return
    // Evita actualizar el estado si se desmonta antes de la respuesta.
    let ignorar = false

    obtenerComentarios(postId).then(({ data, error }) => {
      if (ignorar) return
      if (error) {
        setErrorCarga(`No se han podido cargar los comentarios: ${error.message}`)
      } else {
        setComentarios(data)
      }
    })

    return () => {
      ignorar = true
    }
  }, [abierto, comentarios, postId])

  function alternar() {
    // Al reabrir tras un fallo de carga, se reintenta.
    setErrorCarga('')
    setAbierto((valor) => !valor)
  }

  function alComentar(comentario) {
    setComentarios((lista) => [...(lista ?? []), comentario])
    setTotal((n) => n + 1)
  }

  // Cambia la visibilidad de un comentario y, si sale bien, actualiza solo ese.
  async function moderarComentario(comentarioId, oculto) {
    const { error } = await cambiarVisibilidadComentario(comentarioId, oculto)
    if (!error) {
      setComentarios((lista) =>
        lista.map((c) => (c.id === comentarioId ? { ...c, oculto } : c)),
      )
    }
    return { error }
  }

  // Borra un comentario propio y lo quita de la lista.
  async function borrar(comentarioId) {
    const { error } = await borrarComentario(comentarioId)
    if (!error) {
      setComentarios((lista) => lista.filter((c) => c.id !== comentarioId))
      setTotal((n) => n - 1)
    }
    return { error }
  }

  // Tras banear o desbanear, actualiza al autor en todos sus comentarios de la lista.
  function alCambiarBaneo(autorId, baneado) {
    setComentarios((lista) =>
      lista.map((c) =>
        c.autor?.id === autorId ? { ...c, autor: { ...c.autor, baneado } } : c,
      ),
    )
  }

  return (
    <section className="comentarios">
      <button
        type="button"
        className="boton boton-secundario boton-pequeno"
        onClick={alternar}
        aria-expanded={abierto}
      >
        {abierto ? 'Ocultar comentarios' : `Ver comentarios (${total})`}
      </button>

      {abierto && (
        <>
          {comentarios === null && !errorCarga && <p>Cargando comentarios...</p>}
          {errorCarga && <p role="alert">{errorCarga}</p>}
          {comentarios?.length === 0 && <p>Todavía no hay comentarios</p>}

          {comentarios?.map((comentario) => (
            <Comentario
              key={comentario.id}
              comentario={comentario}
              onBorrar={() => borrar(comentario.id)}
              onCambiarVisibilidad={(oculto) => moderarComentario(comentario.id, oculto)}
              onBaneoCambiado={(baneado) => alCambiarBaneo(comentario.autor.id, baneado)}
            />
          ))}

          {/* Solo experiencia de usuario: RLS ya impide comentar a los baneados */}
          {perfil && !perfil.baneado && (
            <FormularioComentario
              postId={postId}
              texto={borrador}
              onCambiarTexto={setBorrador}
              onComentado={alComentar}
            />
          )}
        </>
      )}
    </section>
  )
}
