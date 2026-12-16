import { useEffect, useState } from 'react'
import { CrearPost } from '../components/CrearPost'
import { PostCard } from '../components/PostCard'
import { useAuth } from '../context/useAuth'
import { obtenerPosts } from '../services/forumManager'

export function Foro() {
  const { perfil } = useAuth()
  const [posts, setPosts] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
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

  function alPublicar(post) {
    setPosts((anteriores) => [post, ...anteriores])
  }

  function alCambiarBaneo(autorId, baneado) {
    setPosts((anteriores) =>
      anteriores.map((post) =>
        post.autor?.id === autorId ? { ...post, autor: { ...post.autor, baneado } } : post,
      ),
    )
  }

  function alBorrar(postId) {
    setPosts((anteriores) => anteriores.filter((post) => post.id !== postId))
  }

  return (
    <>
      <h2>Foro</h2>
      {perfil && !perfil.baneado && <CrearPost onPublicado={alPublicar} />}

      {cargando && <p>Cargando posts...</p>}
      {error && <p role="alert">{error}</p>}
      {!cargando && !error && posts.length === 0 && (
        <p>Todavía no hay publicaciones</p>
      )}
      {posts.map((post) => (
        <PostCard
          key={post.id}
          post={post}
          onBorrado={alBorrar}
          onBaneoCambiado={alCambiarBaneo}
        />
      ))}
    </>
  )
}
