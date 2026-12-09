import { useEffect, useState } from 'react'
import { CrearPost } from '../components/CrearPost'
import { PostCard } from '../components/PostCard'
import { useAuth } from '../context/useAuth'
import { obtenerPosts } from '../services/forumManager'

// Página del foro: formulario para publicar y lista de posts.
export function Foro() {
  const { perfil } = useAuth()
  const [posts, setPosts] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    // Evita actualizar el estado si la página se desmonta antes de la respuesta.
    let ignorar = false

    obtenerPosts().then(({ data, error }) => {
      if (ignorar) return
      if (error) setError(`No se han podido cargar los posts: ${error.message}`)
      else setPosts(data)
      setCargando(false)
    })

    return () => {
      ignorar = true
    }
  }, [])

  // El post nuevo se añade al principio sin volver a consultar.
  function alPublicar(post) {
    setPosts((anteriores) => [post, ...anteriores])
  }

  // Quita de la lista el post borrado por su autor.
  function alBorrar(postId) {
    setPosts((anteriores) => anteriores.filter((post) => post.id !== postId))
  }

  return (
    <>
      <h2>Foro</h2>
      {/* Solo experiencia de usuario: RLS ya impide publicar a los baneados */}
      {perfil && !perfil.baneado && <CrearPost onPublicado={alPublicar} />}

      {cargando && <p>Cargando posts...</p>}
      {error && <p role="alert">{error}</p>}
      {!cargando && !error && posts.length === 0 && (
        <p>Todavía no hay publicaciones</p>
      )}
      {posts.map((post) => (
        <PostCard key={post.id} post={post} onBorrado={alBorrar} />
      ))}
    </>
  )
}
