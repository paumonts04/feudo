import { supabase } from '../lib/supabaseClient'

const COLUMNAS_AUTOR = 'autor:perfiles(id, nombre, rol, baneado)'

const COLUMNAS_POST = `id, usuario_id, contenido, fecha, oculto, ${COLUMNAS_AUTOR}, me_gusta(usuario_id), comentarios(count)`

const COLUMNAS_COMENTARIO = `id, usuario_id, texto, fecha, oculto, ${COLUMNAS_AUTOR}`

const ERROR_SIN_PERMISO = { message: 'No tienes permiso para borrar esto' }

export async function obtenerPosts() {
  const { data, error } = await supabase
    .from('posts')
    .select(COLUMNAS_POST)
    .order('fecha', { ascending: false })
  return { data, error }
}

export async function crearPost(contenido) {
  const { data, error } = await supabase
    .from('posts')
    .insert({ contenido })
    .select(COLUMNAS_POST)
    .single()
  return { data, error }
}

export async function darMeGusta(postId) {
  const { data, error } = await supabase
    .from('me_gusta')
    .insert({ post_id: postId })
  return { data, error }
}

export async function quitarMeGusta(postId, usuarioId) {
  const { data, error } = await supabase
    .from('me_gusta')
    .delete()
    .eq('post_id', postId)
    .eq('usuario_id', usuarioId)
    .select('id')
  return { data, error }
}

export async function obtenerComentarios(postId) {
  const { data, error } = await supabase
    .from('comentarios')
    .select(COLUMNAS_COMENTARIO)
    .eq('post_id', postId)
    .order('fecha', { ascending: true })
  return { data, error }
}

export async function crearComentario(postId, texto) {
  const { data, error } = await supabase
    .from('comentarios')
    .insert({ post_id: postId, texto })
    .select(COLUMNAS_COMENTARIO)
    .single()
  return { data, error }
}

export async function borrarPost(postId) {
  const { data, error } = await supabase
    .from('posts')
    .delete()
    .eq('id', postId)
    .select('id')
  if (error) return { error }
  return { error: data.length === 0 ? ERROR_SIN_PERMISO : null }
}

export async function borrarComentario(comentarioId) {
  const { data, error } = await supabase
    .from('comentarios')
    .delete()
    .eq('id', comentarioId)
    .select('id')
  if (error) return { error }
  return { error: data.length === 0 ? ERROR_SIN_PERMISO : null }
}

export async function cambiarVisibilidadPost(postId, oculto) {
  const { error } = await supabase.rpc('cambiar_visibilidad_post', {
    p_post_id: postId,
    p_oculto: oculto,
  })
  return { error }
}

export async function cambiarVisibilidadComentario(comentarioId, oculto) {
  const { error } = await supabase.rpc('cambiar_visibilidad_comentario', {
    p_comentario_id: comentarioId,
    p_oculto: oculto,
  })
  return { error }
}
