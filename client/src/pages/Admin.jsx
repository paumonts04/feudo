import { useEffect, useState } from 'react'
import { useAuth } from '../context/useAuth'
import { cambiarBaneo, cambiarRol, listarUsuarios } from '../services/userManager'

// Mismos valores que el enum rol de la base de datos.
const ROLES = ['USUARIO', 'MODERADOR', 'ADMIN']

// Panel de usuarios (MODERADOR y ADMIN): lista con su rol y estado de baneo.
export function Admin() {
  const { sesion, perfil } = useAuth()
  const [usuarios, setUsuarios] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    // Evita actualizar el estado si la página se desmonta antes de la respuesta.
    let ignorar = false

    listarUsuarios().then(({ data, error }) => {
      if (ignorar) return
      if (error) setError(`No se han podido cargar los usuarios: ${error.message}`)
      else setUsuarios(data)
      setCargando(false)
    })

    return () => {
      ignorar = true
    }
  }, [])

  // Sustituye en la lista la fila del usuario que ha cambiado.
  function actualizarUsuario(id, cambios) {
    setUsuarios((lista) =>
      lista.map((u) => (u.id === id ? { ...u, ...cambios } : u)),
    )
  }

  return (
    <>
      <h2>Usuarios</h2>
      {cargando && <p>Cargando usuarios...</p>}
      {error && <p role="alert">{error}</p>}
      {!cargando && !error && usuarios.length === 0 && (
        <p>Todavía no hay usuarios</p>
      )}

      {usuarios.length > 0 && (
        // El contenedor permite scroll horizontal en pantallas estrechas.
        <div className="tabla-contenedor">
          <table className="tabla">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Registro</th>
                <th>Rol</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map((usuario) => (
                <FilaUsuario
                  key={usuario.id}
                  usuario={usuario}
                  esPropio={usuario.id === sesion?.user.id}
                  esAdmin={perfil?.rol === 'ADMIN'}
                  onActualizado={actualizarUsuario}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}

// Fila de un usuario, con su propio estado de espera y de error.
function FilaUsuario({ usuario, esPropio, esAdmin, onActualizado }) {
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')

  // Llama a la función SQL y, si va bien, actualiza la fila en la lista.
  async function ejecutar(llamada, cambios) {
    setError('')
    setEnviando(true)
    const { error } = await llamada()
    setEnviando(false)
    // La función SQL lanza sus mensajes en español.
    if (error) setError(error.message)
    else onActualizado(usuario.id, cambios)
  }

  function alCambiarRol(evento) {
    const rol = evento.target.value
    ejecutar(() => cambiarRol(usuario.id, rol), { rol })
  }

  function alternarBaneo() {
    const baneado = !usuario.baneado
    ejecutar(() => cambiarBaneo(usuario.id, baneado), { baneado })
  }

  // La propia fila va desactivada: la base de datos tampoco permite modificarse a uno mismo.
  const desactivado = esPropio || enviando

  // Mismas reglas que la función SQL cambiar_baneo (solo experiencia de usuario):
  // un ADMIN banea a cualquiera menos a sí mismo; un MODERADOR, solo a rol USUARIO.
  const puedeBanear = esAdmin ? !esPropio : usuario.rol === 'USUARIO'

  return (
    <tr>
      <td>
        {usuario.nombre}
        {esPropio && ' (tú)'}
      </td>
      <td>{new Date(usuario.fecha_registro).toLocaleString('es-ES')}</td>
      <td>
        {/* Cambiar roles es solo del ADMIN: el MODERADOR ve el rol como texto */}
        {esAdmin ? (
          <select
            value={usuario.rol}
            onChange={alCambiarRol}
            disabled={desactivado}
            aria-label={`Rol de ${usuario.nombre}`}
          >
            {ROLES.map((rol) => (
              <option key={rol} value={rol}>
                {rol}
              </option>
            ))}
          </select>
        ) : (
          usuario.rol
        )}
      </td>
      <td>
        {usuario.baneado ? 'Baneado' : 'Activo'}{' '}
        {puedeBanear && (
          <button
            type="button"
            className={`boton boton-pequeno ${usuario.baneado ? 'boton-secundario' : 'boton-peligro'}`}
            onClick={alternarBaneo}
            disabled={desactivado}
          >
            {usuario.baneado ? 'Desbanear' : 'Banear'}
          </button>
        )}
        {error && <p role="alert">{error}</p>}
      </td>
    </tr>
  )
}
