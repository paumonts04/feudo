export function formatearKm(metros) {
  return `${(metros / 1000).toFixed(2)} km`
}

export function formatearDesnivel(metros) {
  return metros === null ? '—' : `${Math.round(metros)} m`
}

export function formatearDuracion(segundos) {
  if (segundos === null) return '—'
  const h = Math.floor(segundos / 3600)
  const m = Math.floor((segundos % 3600) / 60)
  const s = segundos % 60
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function formatearKm2(areaM2) {
  return `${(areaM2 / 1e6).toFixed(3)} km²`
}

export function formatearArea(areaM2) {
  return `${formatearKm2(areaM2)} (${Math.round(areaM2 / 1e4)} ha)`
}
