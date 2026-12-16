import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

export function RutaInvitado() {
  const { sesion, cargando } = useAuth()

  if (cargando) return <p>Cargando...</p>
  if (sesion) return <Navigate to="/" replace />
  return <Outlet />
}
