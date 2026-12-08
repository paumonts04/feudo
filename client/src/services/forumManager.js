import { supabase } from '../lib/supabaseClient'

// ForumManager del diagrama de clases: centraliza las consultas del foro.
// Los permisos no se comprueban aquí: los aplica la base de datos con RLS
// (qué se ve y quién puede publicar, comentar o dar me gusta).
// usuario_id nunca se envía al insertar: la base de datos pone auth.uid().

// Columnas de un post: autor (relación posts → perfiles), quién le ha dado
// me gusta y cuántos comentarios visibles tiene.
const COLUMNAS_POST =
  'id, contenido, fecha, oculto, autor:perfiles(nombre), me_gusta(usuario_id), comentarios(count)'

// Columnas de un comentario, con el nombre del autor.
const COLUMNAS_COMENTARIO = 'id, texto, fecha, oculto, autor:perfiles(nombre)'

// Posts visibles para el usuario actual, del más reciente al más antiguo.
export async function obtenerPosts() {
  const { data, error } = await supabase
    .from('posts')
    .select(COLUMNAS_POST)
    .order('fecha', { ascending: false })
  return { data, error }
}

// Publica un post.
export async function crearPost(contenido) {
  const { data, error } = await supabase
    .from('posts')
    .insert({ contenido })
    .select(COLUMNAS_POST)
    .single()
  return { data, error }
}

// Da me gusta a un post. El unique (post_id, usuario_id) impide duplicados.
export async function darMeGusta(postId) {
  const { data, error } = await supabase
    .from('me_gusta')
    .insert({ post_id: postId })
  return { data, error }
}

// Quita el me gusta propio. Si RLS no deja borrar, no hay error, sino cero filas:
// por eso se devuelven las filas borradas.
export async function quitarMeGusta(postId, usuarioId) {
  const { data, error } = await supabase
    .from('me_gusta')
    .delete()
    .eq('post_id', postId)
    .eq('usuario_id', usuarioId)
    .select('id')
  return { data, error }
}

// Comentarios visibles de un post, del más antiguo al más reciente.
export async function obtenerComentarios(postId) {
  const { data, error } = await supabase
    .from('comentarios')
    .select(COLUMNAS_COMENTARIO)
    .eq('post_id', postId)
    .order('fecha', { ascending: true })
  return { data, error }
}

// Publica un comentario en un post.
export async function crearComentario(postId, texto) {
  const { data, error } = await supabase
    .from('comentarios')
    .insert({ post_id: postId, texto })
    .select(COLUMNAS_COMENTARIO)
    .single()
  return { data, error }
}

// Moderación: no se hace update directo porque no hay política de UPDATE.
// Las funciones SQL comprueban el rol en la base de datos y lanzan un error
// en español si quien llama no puede moderar.

// Oculta o muestra un post (MODERADOR, ADMIN).
export async function cambiarVisibilidadPost(postId, oculto) {
  const { error } = await supabase.rpc('cambiar_visibilidad_post', {
    p_post_id: postId,
    p_oculto: oculto,
  })
  return { error }
}

// Oculta o muestra un comentario (MODERADOR, ADMIN).
export async function cambiarVisibilidadComentario(comentarioId, oculto) {
  const { error } = await supabase.rpc('cambiar_visibilidad_comentario', {
    p_comentario_id: comentarioId,
    p_oculto: oculto,
  })
  return { error }
}
