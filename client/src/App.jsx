import { Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { RutaAdmin } from './components/RutaAdmin'
import { RutaInvitado } from './components/RutaInvitado'
import { RutaProtegida } from './components/RutaProtegida'
import { Actividades } from './pages/Actividades'
import { Admin } from './pages/Admin'
import { DetalleActividad } from './pages/DetalleActividad'
import { Foro } from './pages/Foro'
import { Login } from './pages/Login'
import { Registro } from './pages/Registro'

function App() {
  return (
    <Routes>
      {/* Solo sin sesión: login y registro (fuera del Layout) */}
      <Route element={<RutaInvitado />}>
        <Route path="/login" element={<Login />} />
        <Route path="/registro" element={<Registro />} />
      </Route>

      {/* Solo con sesión: todas comparten la barra de navegación */}
      <Route element={<RutaProtegida />}>
        <Route element={<Layout />}>
          <Route path="/" element={<Foro />} />
          <Route path="/actividades" element={<Actividades />} />
          <Route path="/actividades/:id" element={<DetalleActividad />} />
          {/* Dirección antigua de la página del mapa */}
          <Route path="/mapa" element={<Navigate to="/actividades" replace />} />

          {/* Panel de usuarios: solo MODERADOR y ADMIN */}
          <Route element={<RutaAdmin roles={['MODERADOR', 'ADMIN']} />}>
            <Route path="/admin" element={<Admin />} />
          </Route>
        </Route>
      </Route>

      {/* Cualquier otra URL vuelve al inicio */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
