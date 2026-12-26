import { useEffect, useState } from 'react'
import { saveUser } from '../utils/currentUser'

const isTyping = () =>
  Boolean(document.activeElement?.matches('input, textarea'))

function Key({ children }) {
  return (
    <kbd className="rounded-md border border-line px-1.5 font-sans text-fg">{children}</kbd>
  )
}

// A linha de status do nvim, com uma função a mais: dizer quem está usando.
export default function StatusBar({ users, currentUser, onOpenCommands }) {
  const [typing, setTyping] = useState(false)

  useEffect(() => {
    const update = () => setTyping(isTyping())
    // No focusout o foco ainda não chegou ao destino: espera o próximo ciclo.
    const updateLater = () => setTimeout(update)
    document.addEventListener('focusin', update)
    document.addEventListener('focusout', updateLater)
    return () => {
      document.removeEventListener('focusin', update)
      document.removeEventListener('focusout', updateLater)
    }
  }, [])

  return (
    <footer className="fixed inset-x-0 bottom-0 z-30 flex h-11 items-stretch border-t border-line bg-shell text-sm">
      <span
        aria-hidden="true"
        className={`hidden w-28 items-center justify-center font-bold text-bg md:flex ${typing ? 'bg-warn' : 'bg-accent'}`}
      >
        {typing ? 'INSERÇÃO' : 'NORMAL'}
      </span>

      <button
        type="button"
        onClick={onOpenCommands}
        className="flex items-center gap-2 px-4 text-muted transition-colors hover:bg-elevated hover:text-fg"
      >
        <Key>:</Key> comandos
      </button>

      <p className="hidden items-center gap-5 px-3 text-muted lg:flex">
        <span><Key>/</Key> buscar</span>
        <span><Key>j</Key> <Key>k</Key> descer e subir</span>
        <span><Key>n</Key> novo certificado</span>
      </p>

      {users?.length > 0 && (
        <label
          className="ml-auto flex min-w-0 items-center gap-2 px-4"
        >
          <span className={`whitespace-nowrap ${currentUser ? 'text-muted' : 'font-medium text-warn'}`}>
            {currentUser ? 'Você é' : 'Quem é você?'}
          </span>
          <select
            value={currentUser?.id ?? ''}
            onChange={(event) => saveUser(event.target.value)}
            className="min-w-0 max-w-44 truncate rounded-md bg-elevated px-2 py-1 font-medium text-fg"
          >
            {!currentUser && <option value="" disabled>Escolha seu nome</option>}
            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name}
              </option>
            ))}
          </select>
        </label>
      )}
    </footer>
  )
}
