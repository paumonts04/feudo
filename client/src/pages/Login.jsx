// Página de inicio de sesión con email y contraseña.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { mensajeError } from '../utils/errores'

// Traduce los errores de Supabase Auth a mensajes en español.
function traducirError(error) {
  if (error.code === 'invalid_credentials' || error.message === 'Invalid login credentials') {
    return 'Email o contraseña incorrectos'
  }
  return mensajeError(error, 'iniciar sesión')
}

export function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function manejarEnvio(evento) {
    evento.preventDefault()
    setError('')

    setEnviando(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setEnviando(false)

    // Si va bien no se navega aquí: RutaInvitado redirige a "/" al cambiar la sesión.
    if (error) setError(traducirError(error))
  }

  return (
    <div className="auth">
      <div className="tarjeta auth-tarjeta">
        <h1 className="auth-titulo">Feudo</h1>
        <h2>Inicia sesión</h2>
        <form className="formulario" onSubmit={manejarEnvio}>
          <label>
            Email
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          <label>
            Contraseña
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>
          {error && <p role="alert">{error}</p>}
          <button type="submit" className="boton boton-ancho" disabled={enviando}>
            {enviando ? 'Entrando...' : 'Entrar'}
          </button>
        </form>
        <p className="auth-cambio">
          <Link to="/registro">¿No tienes cuenta? Regístrate</Link>
        </p>
      </div>
    </div>
  )
}
