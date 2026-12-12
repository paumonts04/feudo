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

// La atribución de OpenStreetMap es obligatoria por su licencia.
const ATRIBUCION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
// En las miniaturas, versión mínima y sin enlace: la miniatura va dentro de un
// enlace a la actividad y no puede contener otro.
const ATRIBUCION_MINIMA = '&copy; OpenStreetMap'

// Ajusta la vista del mapa a la ruta cada vez que cambian los puntos.
function AjustarVista({ posiciones, padding }) {
  const map = useMap()
  useEffect(() => {
    if (posiciones.length === 0) return
    // Recalcula el tamaño real del contenedor antes de encuadrar: si Leaflet
    // usa un tamaño antiguo, la ruta puede quedar cortada.
    map.invalidateSize()
    map.fitBounds(posiciones, { padding })
  }, [map, posiciones, padding])
  return null
}

// Opciones de Leaflet que desactivan toda la interacción en las miniaturas.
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

// Mapa con una ruta: línea del recorrido (o polígono si "territorio" es true),
// inicio en verde y fin en rojo.
// Con "miniatura", el mapa es estático (sin zoom, arrastre ni controles) y su
// altura la da el contenedor; si no, la altura la fija el CSS de .mapa.
// Se usan CircleMarker en vez de Marker para evitar los iconos por defecto de
// Leaflet, cuyas imágenes no se resuelven bien al empaquetar con Vite.
export function MapaRuta({ puntos, territorio = false, miniatura = false }) {
  // Leaflet solo necesita [lat, lon]. useMemo evita reencuadrar en cada render.
  const posiciones = useMemo(() => puntos.map(([lat, lon]) => [lat, lon]), [puntos])
  const inicio = posiciones[0]
  const fin = posiciones[posiciones.length - 1]
  const padding = miniatura ? PADDING_MINIATURA : PADDING_NORMAL
  // En la miniatura, las formas no reaccionan al ratón: el clic va al enlace.
  // interactive es una opción de creación de Leaflet, no de estilo (pathOptions).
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
      {/* Sin el prefijo de Leaflet, que también es un enlace */}
      {miniatura && <AttributionControl prefix={false} />}
      {/* Con territorio, la ruta se dibuja como polígono relleno; si no, como línea */}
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
