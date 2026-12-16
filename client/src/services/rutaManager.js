import { supabase } from '../lib/supabaseClient'
import { simplificarPuntos } from './gpx'

const BUCKET = 'gpx'

const COLUMNAS_RUTA =
  'id, nombre, archivo, fecha_subida, fecha_inicio, distancia_m, desnivel_m, duracion_s, area_m2, vista_previa'

export async function guardarRuta(usuarioId, archivo, datos) {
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

export async function listarRutas() {
  const { data, error } = await supabase
    .from('rutas')
    .select(COLUMNAS_RUTA)
    .order('fecha_subida', { ascending: false })
  return { data, error }
}

export async function obtenerRuta(rutaId) {
  const { data, error } = await supabase
    .from('rutas')
    .select(`${COLUMNAS_RUTA}, puntos`)
    .eq('id', rutaId)
    .maybeSingle()
  return { data, error }
}

export async function borrarRuta(ruta) {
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
