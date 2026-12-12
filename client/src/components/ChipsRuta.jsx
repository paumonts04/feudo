// Datos de una ruta como chips: distancia, desnivel, duración y territorio.
// - areaM2: lo calcula la base de datos al guardar (null si la ruta no está cerrada).
// - guardada = false: avisa de que el territorio aún no se ha calculado.
// - compacta: textos cortos para las tarjetas de la lista de actividades.
import {
  formatearArea,
  formatearDesnivel,
  formatearDuracion,
  formatearKm,
  formatearKm2,
} from '../utils/formato'

export function ChipsRuta({
  distanciaM,
  desnivelM,
  duracionS,
  areaM2,
  guardada = true,
  compacta = false,
}) {
  const distancia = formatearKm(distanciaM)
  const desnivel = formatearDesnivel(desnivelM)
  const duracion = formatearDuracion(duracionS)

  let territorio
  if (!guardada) territorio = 'El territorio se calcula al guardar la ruta'
  else if (areaM2 === null) {
    territorio = compacta ? 'Sin territorio' : 'Sin territorio: la ruta no está cerrada'
  } else territorio = compacta ? formatearKm2(areaM2) : `Territorio: ${formatearArea(areaM2)}`

  return (
    <div className="chips">
      <span className="chip">{compacta ? distancia : `Distancia: ${distancia}`}</span>
      <span className="chip">{compacta ? `Desnivel ${desnivel}` : `Desnivel: ${desnivel}`}</span>
      <span className="chip">{compacta ? duracion : `Duración: ${duracion}`}</span>
      <span className="chip">{territorio}</span>
    </div>
  )
}
