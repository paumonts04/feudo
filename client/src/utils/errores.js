export function mensajeError(error, accion) {
  if (error.message.includes('row-level security')) {
    return `No tienes permiso para ${accion}`
  }
  return `No se ha podido ${accion}: ${error.message}`
}
