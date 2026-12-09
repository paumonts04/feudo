import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { supabase } from '../lib/supabaseClient'

// Estructura común de las pantallas con sesión: barra de navegación y contenido.
export function Layout() {
  const { perfil, errorPerfil } = useAuth()
  const [error, setError] = useState('')

  // Al cerrar sesión, RutaProtegida redirige sola a "/login".
  async function cerrarSesion() {
    setError('')
    const { error } = await supabase.auth.signOut()
    if (error) setError(`No se ha podido cerrar la sesión: ${error.message}`)
  }

  return (
    <>
      <header className="cabecera">
        <nav className="barra">
          <span className="titulo">Feudo</span>
          <div className="barra-enlaces">
            {/* "end" evita que "/" quede activo en todas las rutas */}
            <NavLink to="/" end>
              Foro
            </NavLink>
            <NavLink to="/actividades">Actividades</NavLink>
            {/* Solo experiencia de usuario: el rol real lo comprueba la base de datos */}
            {(perfil?.rol === 'MODERADOR' || perfil?.rol === 'ADMIN') && (
              <NavLink to="/admin">Usuarios</NavLink>
            )}
          </div>

          <div className="usuario">
            {perfil && <span className="usuario-nombre">{perfil.nombre}</span>}
            <button type="button" className="boton boton-secundario" onClick={cerrarSesion}>
              Cerrar sesión
            </button>
          </div>
        </nav>
        {error && <p role="alert">{error}</p>}
      </header>

      {perfil?.baneado && (
        <p role="alert" className="aviso-baneo">
          Tu cuenta está suspendida: puedes leer, pero no publicar, comentar ni
          dar me gusta.
        </p>
      )}
      {errorPerfil && <p role="alert">No se ha podido cargar tu perfil</p>}

      <main className="contenido">
        <Outlet />
      </main>
    </>
  )
}
