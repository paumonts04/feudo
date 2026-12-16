import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

export function RutaProtegida() {
  const { sesion, cargando } = useAuth()

  if (cargando) return <p>Cargando...</p>
  if (!sesion) return <Navigate to="/login" replace />
  return <Outlet />
}
