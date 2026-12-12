// Traducción común de los errores de Supabase a mensajes en español para el usuario.

// "accion" completa la frase: mensajeError(error, 'comentar') →
// "No tienes permiso para comentar" o "No se ha podido comentar: <mensaje>".
// RLS rechaza la operación, por ejemplo, si el usuario está baneado.
export function mensajeError(error, accion) {
  if (error.message.includes('row-level security')) {
    return `No tienes permiso para ${accion}`
  }
  return `No se ha podido ${accion}: ${error.message}`
}
