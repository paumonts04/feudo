import { useEffect, useMemo } from 'react'
import {
  CircleMarker,
  MapContainer,
  Polygon,
  Polyline,
  TileLayer,
  useMap,
} from 'react-leaflet'
import 'leaflet/dist/leaflet.css'

// Ajusta la vista del mapa a la ruta cada vez que cambian los puntos.
function AjustarVista({ posiciones }) {
  const map = useMap()
  useEffect(() => {
    if (posiciones.length === 0) return
    // Recalcula el tamaño real del contenedor antes de encuadrar: si Leaflet
    // usa un tamaño antiguo, la ruta puede quedar cortada.
    map.invalidateSize()
    map.fitBounds(posiciones, { padding: [20, 20] })
  }, [map, posiciones])
  return null
}

// Mapa con una ruta: línea del recorrido (o polígono si "territorio" es true),
// inicio en verde y fin en rojo.
// Se usan CircleMarker en vez de Marker para evitar los iconos por defecto de
// Leaflet, cuyas imágenes no se resuelven bien al empaquetar con Vite.
export function MapaRuta({ puntos, territorio = false }) {
  // Leaflet solo necesita [lat, lon]. useMemo evita reencuadrar en cada render.
  const posiciones = useMemo(() => puntos.map(([lat, lon]) => [lat, lon]), [puntos])
  const inicio = posiciones[0]
  const fin = posiciones[posiciones.length - 1]

  return (
    <MapContainer
      className="mapa"
      bounds={posiciones}
      boundsOptions={{ padding: [20, 20] }}
      style={{ height: '400px' }}
    >
      {/* La atribución de OpenStreetMap es obligatoria por su licencia */}
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      {/* Con territorio, la ruta se dibuja como polígono relleno; si no, como línea */}
      {territorio ? (
        <Polygon positions={posiciones} pathOptions={{ fillOpacity: 0.3 }} />
      ) : (
        <Polyline positions={posiciones} />
      )}
      <CircleMarker center={inicio} radius={7} pathOptions={{ color: 'green' }} />
      <CircleMarker center={fin} radius={7} pathOptions={{ color: 'red' }} />
      <AjustarVista posiciones={posiciones} />
    </MapContainer>
  )
}
