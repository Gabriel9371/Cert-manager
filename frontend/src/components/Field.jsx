import { cloneElement } from 'react'
import Icon from './Icon'

// Rótulo + controle + mensagem de erro (ou dica). O estilo e os atributos de
// acessibilidade do controle saem daqui, para todos os campos serem iguais.
export default function Field({ label, htmlFor, error, hint, children }) {
  const messageId = error || hint ? `${htmlFor}-message` : undefined

  return (
    <div className="min-w-0">
      <label htmlFor={htmlFor} className="mb-1.5 block font-medium">
        {label}
      </label>
      {cloneElement(children, {
        id: htmlFor,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': messageId,
        className: `min-h-11 w-full rounded-lg border bg-surface px-3 py-2 text-fg placeholder:text-muted transition-colors ${
          error ? 'border-danger' : 'border-line hover:border-accent'
        }`,
      })}
      {error ? (
        <p id={messageId} className="mt-1.5 flex items-start gap-1.5 text-sm">
          <Icon name="EXPIRED" className="mt-0.5 h-4 w-4 text-danger" />
          {error}
        </p>
      ) : hint ? (
        <p id={messageId} className="mt-1.5 text-sm text-muted">{hint}</p>
      ) : null}
    </div>
  )
}
