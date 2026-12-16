import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

export function RutaAdmin({ roles }) {
  const { perfil, cargando } = useAuth()

  if (cargando) return <p>Cargando...</p>
  if (!roles.includes(perfil?.rol)) return <Navigate to="/" replace />
  return <Outlet />
}
