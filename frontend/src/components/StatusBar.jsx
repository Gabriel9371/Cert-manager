import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { userService } from '../services/userService'
import { saveUser, useSavedUser } from '../utils/currentUser'

const isTyping = () =>
  Boolean(document.activeElement?.matches('input, textarea'))

function Key({ children }) {
  return (
    <kbd className="rounded-md border border-line px-1.5 font-sans text-fg">{children}</kbd>
  )
}

// A linha de status do nvim, com uma função a mais: dizer quem está usando.
export default function StatusBar({ onOpenCommands }) {
  const { pathname } = useLocation()
  const savedId = useSavedUser()
  const [users, setUsers] = useState([])
  const [typing, setTyping] = useState(false)

  // Recarrega ao trocar de tela, para refletir usuários criados ou excluídos.
  useEffect(() => {
    let ignore = false
    userService
      .list()
      .then((data) => {
        if (!ignore) setUsers(data)
      })
      .catch(() => {
        // A própria tela já avisa quando o servidor não responde.
      })
    return () => {
      ignore = true
    }
  }, [pathname])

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

  const current = users.find((user) => String(user.id) === savedId)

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

      {users.length > 0 && (
        <label
          className="ml-auto flex min-w-0 items-center gap-2 px-4"
        >
          <span className={`whitespace-nowrap ${current ? 'text-muted' : 'font-medium text-warn'}`}>
            {current ? 'Você é' : 'Quem é você?'}
          </span>
          <select
            value={current ? savedId : ''}
            onChange={(event) => saveUser(event.target.value)}
            className="min-w-0 max-w-44 truncate rounded-md bg-elevated px-2 py-1 font-medium text-fg"
          >
            {!current && <option value="" disabled>Escolha seu nome</option>}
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
