// Hook para leer la autenticación desde cualquier componente:
// const { sesion, perfil, errorPerfil, cargando, esModerador, esAdmin } = useAuth()
import { useContext } from 'react'
import { AuthContext } from './AuthContext'

export function useAuth() {
  return useContext(AuthContext)
}
