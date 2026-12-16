import { supabase } from '../lib/supabaseClient'

export async function listarUsuarios() {
  const { data, error } = await supabase
    .from('perfiles')
    .select('id, nombre, rol, baneado, fecha_registro')
    .order('nombre', { ascending: true })
  return { data, error }
}

export async function cambiarBaneo(usuarioId, baneado) {
  const { error } = await supabase.rpc('cambiar_baneo', {
    p_usuario_id: usuarioId,
    p_baneado: baneado,
  })
  return { error }
}

export async function cambiarRol(usuarioId, rol) {
  const { error } = await supabase.rpc('cambiar_rol', {
    p_usuario_id: usuarioId,
    p_rol: rol,
  })
  return { error }
}
