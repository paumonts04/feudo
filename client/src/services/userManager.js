import { supabase } from '../lib/supabaseClient'

// UserManager del diagrama de clases: centraliza las consultas de usuarios.
// No hay update directo sobre perfiles (no existe política de UPDATE): los cambios
// de rol y baneo pasan por funciones SQL que comprueban el rol de quien llama y
// lanzan un error en español si no tiene permiso.

// Todos los perfiles, ordenados por nombre.
export async function listarUsuarios() {
  const { data, error } = await supabase
    .from('perfiles')
    .select('id, nombre, rol, baneado, fecha_registro')
    .order('nombre', { ascending: true })
  return { data, error }
}

// Banea o desbanea a un usuario: MODERADOR (solo a rol USUARIO) o ADMIN; no sobre uno mismo.
export async function cambiarBaneo(usuarioId, baneado) {
  const { error } = await supabase.rpc('cambiar_baneo', {
    p_usuario_id: usuarioId,
    p_baneado: baneado,
  })
  return { error }
}

// Cambia el rol de un usuario (ADMIN; no sobre uno mismo).
export async function cambiarRol(usuarioId, rol) {
  const { error } = await supabase.rpc('cambiar_rol', {
    p_usuario_id: usuarioId,
    p_rol: rol,
  })
  return { error }
}
