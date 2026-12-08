import { supabase } from '../lib/supabaseClient'

// ForumManager del diagrama de clases: centraliza las consultas del foro.
// Los permisos no se comprueban aquí: los aplica la base de datos con RLS
// (qué posts se ven y quién puede publicar).

// Columnas de un post, con el nombre del autor mediante la relación posts → perfiles.
const COLUMNAS_POST = 'id, contenido, fecha, oculto, autor:perfiles(nombre)'

// Posts visibles para el usuario actual, del más reciente al más antiguo.
export async function obtenerPosts() {
  const { data, error } = await supabase
    .from('posts')
    .select(COLUMNAS_POST)
    .order('fecha', { ascending: false })
  return { data, error }
}

// Publica un post. No se envía usuario_id: la base de datos pone auth.uid().
export async function crearPost(contenido) {
  const { data, error } = await supabase
    .from('posts')
    .insert({ contenido })
    .select(COLUMNAS_POST)
    .single()
  return { data, error }
}
