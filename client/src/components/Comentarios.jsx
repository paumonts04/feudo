import { useEffect, useState } from 'react'
import { useAuth } from '../context/useAuth'
import {
  cambiarVisibilidadComentario,
  crearComentario,
  obtenerComentarios,
} from '../services/forumManager'
import { BotonModeracion } from './BotonModeracion'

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
              <p className="tarjeta-cabecera">
                <strong>{comentario.autor?.nombre ?? 'Usuario desconocido'}</strong>{' '}
                <time className="fecha" dateTime={comentario.fecha}>
                  {new Date(comentario.fecha).toLocaleString('es-ES')}
                </time>{' '}
                {/* Solo lo ven moderadores y admins */}
                {comentario.oculto && <span className="etiqueta-oculto">Oculto</span>}
              </p>
              <p className="contenido-post">{comentario.texto}</p>
              <BotonModeracion
                oculto={comentario.oculto}
                onCambiar={(oculto) => moderarComentario(comentario.id, oculto)}
              />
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
