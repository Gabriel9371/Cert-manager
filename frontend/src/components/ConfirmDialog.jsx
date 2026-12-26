import Button from './Button'
import Dialog from './Dialog'

export default function ConfirmDialog({
  title,
  message,
  confirmLabel = 'Confirmar',
  busyLabel = 'Aguarde…',
  busy = false,
  onConfirm,
  onCancel,
}) {
  return (
    <Dialog title={title} busy={busy} onClose={onCancel}>
      <p className="mt-4 text-muted">{message}</p>
      <div className="mt-6 flex justify-end gap-2">
        {/* O foco começa em Cancelar: um Enter distraído não apaga nada. */}
        <Button onClick={onCancel} disabled={busy} data-autofocus>
          Cancelar
        </Button>
        <Button variant="danger" onClick={onConfirm} disabled={busy}>
          {busy ? busyLabel : confirmLabel}
        </Button>
      </div>
    </Dialog>
  )
}
