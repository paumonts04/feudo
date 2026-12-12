import { supabase } from '../lib/supabaseClient'
import { simplificarPuntos } from './gpx'

// Gestión de las rutas GPX: archivo original en Storage (bucket privado gpx) y
// datos calculados en la tabla rutas. RLS limita todo a lo propio, tanto en la
// tabla como en Storage. usuario_id no se envía: la base de datos pone auth.uid().

const BUCKET = 'gpx'

// Columnas de la lista: sin puntos, para no descargar miles de coordenadas por ruta.
// vista_previa (unos 100 puntos) basta para la miniatura del mapa.
const COLUMNAS_RUTA =
  'id, nombre, archivo, fecha_subida, fecha_inicio, distancia_m, desnivel_m, duracion_s, area_m2, vista_previa'

// Sube el GPX a la carpeta del usuario y guarda la fila con sus datos.
// Storage y la tabla no comparten transacción: si el insert falla, se borra el
// archivo recién subido (compensación) para no dejarlo huérfano.
export async function guardarRuta(usuarioId, archivo, datos) {
  // Nombre aleatorio: evita choques y caracteres raros del nombre original.
  const path = `${usuarioId}/${crypto.randomUUID()}.gpx`

  const { error: errorSubida } = await supabase.storage
    .from(BUCKET)
    .upload(path, archivo, { contentType: 'application/gpx+xml' })
  if (errorSubida) return { data: null, error: errorSubida }

  const { data, error } = await supabase
    .from('rutas')
    .insert({
      nombre: datos.nombre,
      archivo: path,
      fecha_inicio: datos.fechaInicio,
      distancia_m: datos.distanciaM,
      desnivel_m: datos.desnivelM,
      duracion_s: datos.duracionS,
      puntos: datos.puntos,
      vista_previa: simplificarPuntos(datos.puntos),
    })
    .select(COLUMNAS_RUTA)
    .single()

  if (error) {
    await supabase.storage.from(BUCKET).remove([path])
    return { data: null, error }
  }
  return { data, error: null }
}

// Rutas propias, de la más reciente a la más antigua (sin puntos).
export async function listarRutas() {
  const { data, error } = await supabase
    .from('rutas')
    .select(COLUMNAS_RUTA)
    .order('fecha_subida', { ascending: false })
  return { data, error }
}

// Ruta completa con todos sus puntos, para la página de detalle.
// data es null si no existe o RLS no la devuelve (no es propia).
export async function obtenerRuta(rutaId) {
  const { data, error } = await supabase
    .from('rutas')
    .select(`${COLUMNAS_RUTA}, puntos`)
    .eq('id', rutaId)
    .maybeSingle()
  return { data, error }
}

// Borra la fila y después el archivo de Storage.
// Devuelve { error, filaBorrada } para saber si quitarla de la lista aunque
// falle el borrado del archivo.
export async function borrarRuta(ruta) {
  // Si RLS no deja borrar, no hay error sino cero filas: se piden las borradas.
  const { data, error } = await supabase
    .from('rutas')
    .delete()
    .eq('id', ruta.id)
    .select('id')
  if (error) return { error, filaBorrada: false }
  if (data.length === 0) {
    return { error: new Error('No tienes permiso para borrar esta ruta'), filaBorrada: false }
  }

  const { error: errorArchivo } = await supabase.storage.from(BUCKET).remove([ruta.archivo])
  if (errorArchivo) {
    return {
      error: new Error(`La ruta se ha borrado, pero no su archivo GPX: ${errorArchivo.message}`),
      filaBorrada: true,
    }
  }
  return { error: null, filaBorrada: true }
}
