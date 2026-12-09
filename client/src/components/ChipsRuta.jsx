import {
  formatearArea,
  formatearDesnivel,
  formatearDuracion,
  formatearKm,
} from '../utils/formato'

// Datos de una ruta como chips: distancia, desnivel, duración y territorio.
// areaM2 lo calcula la base de datos al guardar (null si la ruta no está cerrada);
// con guardada = false se avisa de que aún no se ha calculado.
export function ChipsRuta({ distanciaM, desnivelM, duracionS, areaM2, guardada = true }) {
  let territorio
  if (!guardada) territorio = 'El territorio se calcula al guardar la ruta'
  else if (areaM2 === null) territorio = 'Sin territorio: la ruta no está cerrada'
  else territorio = `Territorio: ${formatearArea(areaM2)}`

  return (
    <div className="chips">
      <span className="chip">Distancia: {formatearKm(distanciaM)}</span>
      <span className="chip">Desnivel: {formatearDesnivel(desnivelM)}</span>
      <span className="chip">Duración: {formatearDuracion(duracionS)}</span>
      <span className="chip">{territorio}</span>
    </div>
  )
}
