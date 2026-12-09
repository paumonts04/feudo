import { useEffect, useState } from 'react'
import { useAuth } from '../context/useAuth'
import {
  borrarComentario,
  cambiarVisibilidadComentario,
  crearComentario,
  obtenerComentarios,
} from '../services/forumManager'
import { AccionesContenido } from './AccionesContenido'
import { EtiquetaOculto } from './EtiquetaOculto'

// Mismo límite que el CHECK de la tabla comentarios.
const MAX_CARACTERES = 1000

// CommentList del diagrama: comentarios de un post, cargados al abrirlos.
export function Comentarios({ postId, totalInicial }) {
  const { perfil } = useAuth()
  const [abierto, setAbierto] = useState(false)
  const [total, setTotal] = useState(totalInicial ?? 0)
  // null = todavía no cargados.
  const [comentarios, setComentarios] = useState(null)
  const [errorCarga, setErrorCarga] = useState('')

  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [errorEnvio, setErrorEnvio] = useState('')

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

  const vacio = texto.trim() === ''

  async function comentar(evento) {
    evento.preventDefault()
    if (vacio || enviando) return

    setErrorEnvio('')
    setEnviando(true)
    const { data, error } = await crearComentario(postId, texto.trim())
    setEnviando(false)

    if (error) {
      // RLS rechaza la inserción, por ejemplo, si el usuario está baneado.
      if (error.message.includes('row-level security')) {
        setErrorEnvio('No tienes permiso para comentar')
      } else {
        setErrorEnvio(`No se ha podido comentar: ${error.message}`)
      }
      return
    }

    setTexto('')
    setComentarios((lista) => [...(lista ?? []), data])
    setTotal((n) => n + 1)
  }

  // Aplica cambios a un solo comentario de la lista.
  function actualizarComentario(comentarioId, cambiar) {
    setComentarios((lista) =>
      lista.map((c) => (c.id === comentarioId ? cambiar(c) : c)),
    )
  }

  // Cambia la visibilidad de un comentario y, si sale bien, actualiza solo ese.
  async function moderarComentario(comentarioId, oculto) {
    const { error } = await cambiarVisibilidadComentario(comentarioId, oculto)
    if (!error) actualizarComentario(comentarioId, (c) => ({ ...c, oculto }))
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

  const idCampo = `nuevo-comentario-${postId}`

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
            <div key={comentario.id} className="comentario">
              <div className="tarjeta-cabecera">
                <strong>{comentario.autor?.nombre ?? 'Usuario desconocido'}</strong>
                <time className="fecha" dateTime={comentario.fecha}>
                  {new Date(comentario.fecha).toLocaleString('es-ES')}
                </time>
                {/* RLS solo devuelve los ocultos a moderadores, admins y a su autor */}
                <EtiquetaOculto oculto={comentario.oculto} usuarioId={comentario.usuario_id} />
                <AccionesContenido
                  elemento={comentario}
                  onBorrar={() => borrar(comentario.id)}
                  onCambiarVisibilidad={(oculto) => moderarComentario(comentario.id, oculto)}
                  onBaneoCambiado={(baneado) => alCambiarBaneo(comentario.autor.id, baneado)}
                />
              </div>
              <p className="contenido-post">{comentario.texto}</p>
            </div>
          ))}

          {/* Solo experiencia de usuario: RLS ya impide comentar a los baneados */}
          {perfil && !perfil.baneado && (
            <form className="formulario" onSubmit={comentar}>
              <label htmlFor={idCampo}>Nuevo comentario</label>
              <textarea
                id={idCampo}
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                maxLength={MAX_CARACTERES}
                rows={2}
              />
              <p className="contador">
                {texto.length}/{MAX_CARACTERES}
              </p>
              <button type="submit" className="boton" disabled={vacio || enviando}>
                {enviando ? 'Comentando...' : 'Comentar'}
              </button>
              {errorEnvio && <p role="alert">{errorEnvio}</p>}
            </form>
          )}
        </>
      )}
    </section>
  )
}
