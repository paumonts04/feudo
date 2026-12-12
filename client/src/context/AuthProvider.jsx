// Proveedor de autenticación: mantiene la sesión de Supabase Auth y el perfil del
// usuario, y los comparte con toda la app (se leen con useAuth()).
import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { AuthContext } from './AuthContext'

export function AuthProvider({ children }) {
  const [sesion, setSesion] = useState(null)
  const [perfil, setPerfil] = useState(null)
  const [errorPerfil, setErrorPerfil] = useState(null)
  // true hasta tener la sesión y, si hay usuario, su perfil: así las rutas no se
  // muestran con datos a medias.
  const [cargando, setCargando] = useState(true)
  // Id del usuario cuyo perfil se consultó por última vez (haya ido bien o no).
  // Es una referencia y no un estado porque solo se lee en el callback de Supabase.
  const usuarioDelPerfil = useRef(null)

  useEffect(() => {
    // Supabase avisa de la sesión inicial y de cada cambio (login, logout, renovación del token).
    // Aquí no se consulta Supabase: hacerlo dentro de este callback puede bloquear el cliente.
    const { data } = supabase.auth.onAuthStateChange((_evento, nuevaSesion) => {
      setSesion(nuevaSesion)
      if (!nuevaSesion) {
        usuarioDelPerfil.current = null
        setPerfil(null)
        setErrorPerfil(null)
        setCargando(false)
      } else if (nuevaSesion.user.id !== usuarioDelPerfil.current) {
        // Usuario distinto: se descarta el perfil anterior y el efecto de abajo carga el suyo.
        // Si solo se renueva el token, el perfil no cambia y no se vuelve a cargar.
        setPerfil(null)
        setErrorPerfil(null)
        setCargando(true)
      }
    })

    return () => data.subscription.unsubscribe()
  }, [])

  const usuarioId = sesion?.user.id ?? null

  // Carga el perfil (tabla perfiles) cada vez que cambia el usuario de la sesión.
  useEffect(() => {
    if (!usuarioId) return

    // Si el usuario cambia antes de que llegue la respuesta, esta se ignora.
    let ignorar = false

    supabase
      .from('perfiles')
      .select('id, nombre, rol, baneado, fecha_registro')
      .eq('id', usuarioId)
      .single()
      .then(({ data, error }) => {
        if (ignorar) return
        usuarioDelPerfil.current = usuarioId
        setPerfil(error ? null : data)
        setErrorPerfil(error ?? null)
        setCargando(false)
      })

    return () => {
      ignorar = true
    }
  }, [usuarioId])

  // Solo para decidir qué se muestra: los permisos reales los comprueba la base de datos.
  const esAdmin = perfil?.rol === 'ADMIN'
  const esModerador = esAdmin || perfil?.rol === 'MODERADOR'

  return (
    <AuthContext.Provider
      value={{ sesion, perfil, errorPerfil, cargando, esModerador, esAdmin }}
    >
      {children}
    </AuthContext.Provider>
  )
}
