import { useEffect, useState } from 'react'
import { useAuth } from '../context/useAuth'
import { cambiarBaneo } from '../services/userManager'
import { MenuAcciones } from './MenuAcciones'

const DURACION_AVISO_MS = 4000

export function AccionesContenido({
  elemento,
  esPost = false,
  onBorrar,
  onCambiarVisibilidad,
  onBaneoCambiado,
}) {
  const { perfil, esModerador, esAdmin } = useAuth()
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')

  useEffect(() => {
    if (!aviso) return
    const temporizador = setTimeout(() => setAviso(''), DURACION_AVISO_MS)
    return () => clearTimeout(temporizador)
  }, [aviso])

  if (!perfil) return null

  const autor = elemento.autor
  const esPropio = elemento.usuario_id === perfil.id
  const puedeBanear =
    autor != null &&
    (esAdmin ? autor.id !== perfil.id : esModerador && autor.rol === 'USUARIO')

  async function ejecutar(llamada) {
    setError('')
    setAviso('')
    setEnviando(true)
    const { error } = await llamada()
    setEnviando(false)
    if (error) setError(error.message)
    return !error
  }

  function borrar() {
    const mensaje = esPost
      ? '¿Seguro que quieres borrar este post? También se borrarán sus comentarios y me gusta.'
      : '¿Seguro que quieres borrar este comentario?'
    if (!window.confirm(mensaje)) return
    ejecutar(onBorrar)
  }

  function alternarVisibilidad() {
    ejecutar(() => onCambiarVisibilidad(!elemento.oculto))
  }

  async function alternarBaneo() {
    const banear = !autor.baneado
    const confirmacion = banear
      ? `¿Seguro que quieres banear a ${autor.nombre}? No podrá publicar, comentar ni dar me gusta.`
      : `¿Seguro que quieres desbanear a ${autor.nombre}?`
    if (!window.confirm(confirmacion)) return

    const correcto = await ejecutar(() => cambiarBaneo(autor.id, banear))
    if (correcto) {
      onBaneoCambiado(banear)
      setAviso(banear ? `Has baneado a ${autor.nombre}` : `Has desbaneado a ${autor.nombre}`)
    }
  }

  const acciones = []
  if (esPropio) {
    acciones.push({ etiqueta: 'Borrar', alHacer: borrar, peligro: true })
  }
  if (esModerador) {
    acciones.push({
      etiqueta: elemento.oculto ? 'Mostrar' : 'Ocultar',
      alHacer: alternarVisibilidad,
    })
  }
  if (puedeBanear) {
    acciones.push({
      etiqueta: autor.baneado ? `Desbanear a ${autor.nombre}` : `Banear a ${autor.nombre}`,
      alHacer: alternarBaneo,
      peligro: true,
    })
  }

  return (
    <>
      <MenuAcciones acciones={acciones} desactivado={enviando} />
      {error && <p role="alert">{error}</p>}
      {aviso && (
        <p role="status" className="aviso-exito">
          {aviso}
        </p>
      )}
    </>
  )
}
