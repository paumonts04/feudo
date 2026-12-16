import { useEffect, useState } from 'react'
import { useAuth } from '../context/useAuth'
import { cambiarBaneo, cambiarRol, listarUsuarios } from '../services/userManager'

const ROLES = ['USUARIO', 'MODERADOR', 'ADMIN']

export function Admin() {
  const { sesion, esAdmin } = useAuth()
  const [usuarios, setUsuarios] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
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
                  esAdmin={esAdmin}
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

function FilaUsuario({ usuario, esPropio, esAdmin, onActualizado }) {
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')

  async function ejecutar(llamada, cambios) {
    setError('')
    setEnviando(true)
    const { error } = await llamada()
    setEnviando(false)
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

  const desactivado = esPropio || enviando

  const puedeBanear = esAdmin ? !esPropio : usuario.rol === 'USUARIO'

  return (
    <tr>
      <td>
        {usuario.nombre}
        {esPropio && ' (tú)'}
      </td>
      <td>{new Date(usuario.fecha_registro).toLocaleString('es-ES')}</td>
      <td>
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
