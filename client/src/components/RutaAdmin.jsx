import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

// Layout para rutas restringidas por rol: si el rol del usuario no está en
// "roles", redirige al foro.
// Solo mejora la experiencia: la seguridad real está en las funciones SQL,
// que comprueban el rol por su cuenta.
export function RutaAdmin({ roles }) {
  const { perfil, cargando } = useAuth()

  // Espera a que se cargue la sesión y el perfil antes de decidir.
  if (cargando) return <p>Cargando...</p>
  if (!roles.includes(perfil?.rol)) return <Navigate to="/" replace />
  return <Outlet />
}
