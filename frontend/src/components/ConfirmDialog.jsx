import { useEffect } from 'react'
import Button from './Button'

export default function ConfirmDialog({
  title,
  message,
  confirmLabel = 'Confirmar',
  busyLabel = 'Aguarde…',
  busy = false,
  onConfirm,
  onCancel,
}) {
  // Esc fecha o modal, exceto enquanto uma operação está em andamento.
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape' && !busy) onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [busy, onCancel])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      onClick={() => !busy && onCancel()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        className="w-full max-w-md rounded-2xl border border-line bg-surface p-6"
        onClick={(event) => event.stopPropagation()}
      >
        <h3 id="confirm-title" className="text-2xl font-bold leading-tight">
          {title}
        </h3>
        <p className="mt-4 text-base text-muted">{message}</p>

        <div className="mt-6 flex justify-end gap-2">
          {/* O foco começa em Cancelar: um Enter distraído não apaga nada. */}
          <Button onClick={onCancel} disabled={busy} autoFocus>
            Cancelar
          </Button>
          <Button variant="danger" onClick={onConfirm} disabled={busy}>
            {busy ? busyLabel : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  )
}
