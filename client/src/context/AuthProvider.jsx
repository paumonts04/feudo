import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { AuthContext } from './AuthContext'

export function AuthProvider({ children }) {
  const [sesion, setSesion] = useState(null)
  const [perfil, setPerfil] = useState(null)
  const [errorPerfil, setErrorPerfil] = useState(null)
  const [cargando, setCargando] = useState(true)
  const usuarioDelPerfil = useRef(null)

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_evento, nuevaSesion) => {
      setSesion(nuevaSesion)
      if (!nuevaSesion) {
        usuarioDelPerfil.current = null
        setPerfil(null)
        setErrorPerfil(null)
        setCargando(false)
      } else if (nuevaSesion.user.id !== usuarioDelPerfil.current) {
        setPerfil(null)
        setErrorPerfil(null)
        setCargando(true)
      }
    })

    return () => data.subscription.unsubscribe()
  }, [])

  const usuarioId = sesion?.user.id ?? null

  useEffect(() => {
    if (!usuarioId) return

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
