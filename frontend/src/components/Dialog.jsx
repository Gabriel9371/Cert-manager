import { useEffect, useRef } from 'react'

// Usa o <dialog> do navegador: ele já prende o foco e bloqueia o resto da tela.
// O elemento com data-autofocus recebe o foco ao abrir.
export default function Dialog({ title, busy = false, onClose, children }) {
  const ref = useRef(null)

  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    dialog.querySelector('[data-autofocus]')?.focus()
    return () => dialog.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={(event) => {
        event.preventDefault()
        if (!busy) onClose()
      }}
      onMouseDown={(event) => {
        // O alvo só é o próprio <dialog> quando o clique foi fora do conteúdo.
        if (event.target === event.currentTarget && !busy) onClose()
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-line bg-surface text-fg backdrop:bg-black/70"
    >
      <div className="p-6">
        <h3 id="dialog-title" className="text-2xl font-bold leading-tight">
          {title}
        </h3>
        {children}
      </div>
    </dialog>
  )
}
