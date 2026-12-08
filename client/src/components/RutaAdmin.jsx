import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

// Layout para las rutas de administración: si el rol no es ADMIN, redirige al foro.
// Solo mejora la experiencia: la seguridad real está en las funciones SQL,
// que comprueban el rol por su cuenta.
export function RutaAdmin() {
  const { perfil, cargando } = useAuth()

  // Espera a que se cargue la sesión y el perfil antes de decidir.
  if (cargando) return <p>Cargando...</p>
  if (perfil?.rol !== 'ADMIN') return <Navigate to="/" replace />
  return <Outlet />
}
