import { useEffect, useMemo } from 'react'
import {
  AttributionControl,
  CircleMarker,
  MapContainer,
  Polygon,
  Polyline,
  TileLayer,
  useMap,
} from 'react-leaflet'
import 'leaflet/dist/leaflet.css'

const ATRIBUCION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
const ATRIBUCION_MINIMA = '&copy; OpenStreetMap'

function AjustarVista({ posiciones, padding }) {
  const map = useMap()
  useEffect(() => {
    if (posiciones.length === 0) return
    map.invalidateSize()
    map.fitBounds(posiciones, { padding })
  }, [map, posiciones, padding])
  return null
}

const SIN_INTERACCION = {
  zoomControl: false,
  dragging: false,
  scrollWheelZoom: false,
  doubleClickZoom: false,
  touchZoom: false,
  boxZoom: false,
  keyboard: false,
  attributionControl: false,
}

const PADDING_NORMAL = [20, 20]
const PADDING_MINIATURA = [10, 10]

export function MapaRuta({ puntos, territorio = false, miniatura = false }) {
  const posiciones = useMemo(() => puntos.map(([lat, lon]) => [lat, lon]), [puntos])
  const inicio = posiciones[0]
  const fin = posiciones[posiciones.length - 1]
  const padding = miniatura ? PADDING_MINIATURA : PADDING_NORMAL
  const interactivo = !miniatura

  return (
    <MapContainer
      className={miniatura ? 'mapa mapa-miniatura' : 'mapa'}
      bounds={posiciones}
      boundsOptions={{ padding }}
      {...(miniatura ? SIN_INTERACCION : {})}
    >
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution={miniatura ? ATRIBUCION_MINIMA : ATRIBUCION}
      />
      {miniatura && <AttributionControl prefix={false} />}
      {territorio ? (
        <Polygon
          positions={posiciones}
          pathOptions={{ fillOpacity: 0.3 }}
          interactive={interactivo}
        />
      ) : (
        <Polyline positions={posiciones} interactive={interactivo} />
      )}
      <CircleMarker
        center={inicio}
        radius={miniatura ? 4 : 7}
        pathOptions={{ color: 'green' }}
        interactive={interactivo}
      />
      <CircleMarker
        center={fin}
        radius={miniatura ? 4 : 7}
        pathOptions={{ color: 'red' }}
        interactive={interactivo}
      />
      <AjustarVista posiciones={posiciones} padding={padding} />
    </MapContainer>
  )
}
