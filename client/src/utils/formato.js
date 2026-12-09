// Formateo de los datos de una ruta, común a la lista y al detalle de actividades.
// Los valores que pueden faltar (desnivel, duración, área) llegan como null.

// Distancia en metros como kilómetros con dos decimales.
export function formatearKm(metros) {
  return `${(metros / 1000).toFixed(2)} km`
}

// Desnivel positivo en metros; null si el GPX no tiene altitudes.
export function formatearDesnivel(metros) {
  return metros === null ? '—' : `${Math.round(metros)} m`
}

// Duración en segundos como h:mm:ss; null si el GPX no tiene horas.
export function formatearDuracion(segundos) {
  if (segundos === null) return '—'
  const h = Math.floor(segundos / 3600)
  const m = Math.floor((segundos % 3600) / 60)
  const s = segundos % 60
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

// Área en m² como km² con tres decimales.
export function formatearKm2(areaM2) {
  return `${(areaM2 / 1e6).toFixed(3)} km²`
}

// Área en m² como km² y hectáreas: "0.123 km² (12 ha)".
export function formatearArea(areaM2) {
  return `${formatearKm2(areaM2)} (${Math.round(areaM2 / 1e4)} ha)`
}
