import { useEffect, useId, useRef, useState } from 'react'

// Botón "⋯" que despliega un menú de acciones.
// acciones: [{ etiqueta, alHacer, peligro }]. Si no hay ninguna, no se muestra.
// Se cierra al elegir una opción, al hacer clic fuera y con Escape.
export function MenuAcciones({ acciones, desactivado = false }) {
  const [abierto, setAbierto] = useState(false)
  const contenedor = useRef(null)
  const boton = useRef(null)
  const idMenu = useId()

  useEffect(() => {
    if (!abierto) return

    // Al abrir, el foco pasa a la primera opción para poder usar el teclado.
    contenedor.current?.querySelector('[role="menuitem"]')?.focus()

    function alPulsarFuera(evento) {
      if (!contenedor.current?.contains(evento.target)) setAbierto(false)
    }
    function alPulsarTecla(evento) {
      if (evento.key === 'Escape') {
        setAbierto(false)
        boton.current?.focus()
      }
    }

    document.addEventListener('mousedown', alPulsarFuera)
    document.addEventListener('keydown', alPulsarTecla)
    return () => {
      document.removeEventListener('mousedown', alPulsarFuera)
      document.removeEventListener('keydown', alPulsarTecla)
    }
  }, [abierto])

  if (acciones.length === 0) return null

  function elegir(accion) {
    setAbierto(false)
    accion.alHacer()
  }

  return (
    <div className="menu-acciones" ref={contenedor}>
      <button
        ref={boton}
        type="button"
        className="menu-acciones-boton"
        aria-label="Más acciones"
        aria-haspopup="menu"
        aria-expanded={abierto}
        aria-controls={abierto ? idMenu : undefined}
        onClick={() => setAbierto((valor) => !valor)}
        disabled={desactivado}
      >
        ⋯
      </button>

      {abierto && (
        <ul id={idMenu} className="menu-acciones-lista" role="menu">
          {acciones.map((accion) => (
            <li key={accion.etiqueta} role="none">
              <button
                type="button"
                role="menuitem"
                className={
                  accion.peligro
                    ? 'menu-acciones-opcion menu-acciones-peligro'
                    : 'menu-acciones-opcion'
                }
                onClick={() => elegir(accion)}
              >
                {accion.etiqueta}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
