import { useCallback, useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { userService } from '../services/userService'
import { useSavedUser } from '../utils/currentUser'
import { useShortcuts } from '../utils/useShortcuts'
import CommandBar from './CommandBar'
import Icon from './Icon'
import StatusBar from './StatusBar'

const links = [
  { to: '/', label: 'Painel', end: true, icon: 'signal' },
  { to: '/certificados', label: 'Certificados', icon: 'certificate' },
  { to: '/importacao', label: 'Importar', icon: 'import' },
  { to: '/usuarios', label: 'Usuários', icon: 'users' },
  { to: '/logs', label: 'Logs', icon: 'logs' },
]

const linkClass = ({ isActive }) =>
  `flex flex-1 flex-col items-center gap-1 rounded-lg px-1 py-2 text-xs transition-colors md:flex-none md:flex-row md:gap-3 md:px-3 md:py-2.5 md:text-base ${
    isActive
      ? 'bg-primary font-medium text-white'
      : 'text-accent-soft hover:bg-elevated hover:text-white'
  }`

export default function Layout() {
  const [commandsOpen, setCommandsOpen] = useState(false)
  const openCommands = useCallback(() => setCommandsOpen(true), [])
  useShortcuts({ onOpenCommands: openCommands })

  // Usuários ficam aqui para a barra inferior e as telas usarem a mesma lista.
  // null = ainda não carregou (ou o servidor não respondeu).
  const { pathname } = useLocation()
  const savedUserId = useSavedUser()
  const [users, setUsers] = useState(null)
  const [usersKey, setUsersKey] = useState(0)
  const reloadUsers = useCallback(() => setUsersKey((key) => key + 1), [])
  const currentUser = users?.find((user) => String(user.id) === savedUserId) ?? null

  useEffect(() => {
    let ignore = false
    userService
      .list()
      .then((data) => {
        if (!ignore) setUsers(data)
      })
      .catch(() => {
        // Cada tela já avisa quando o servidor não responde.
      })
    return () => {
      ignore = true
    }
  }, [pathname, usersKey])

  // Aviso curto depois de uma ação que deu certo.
  const [notice, setNotice] = useState(null)
  const notify = useCallback((text) => setNotice({ text }), [])

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(null), 5000)
    return () => clearTimeout(timer)
  }, [notice])

  return (
    <div className="flex min-h-screen flex-col pb-11 md:flex-row">
      <aside className="border-b border-line bg-shell md:border-b-0 md:border-r px-2 py-3 md:sticky md:top-0 md:flex md:h-[calc(100vh-2.75rem)] md:w-60 md:shrink-0 md:flex-col md:overflow-hidden md:px-4 md:py-6">
        <h1 className="mb-3 px-2 text-2xl font-bold leading-none text-fg md:mb-8">
          Cert_Manager__
        </h1>
        <nav aria-label="Menu principal" className="flex md:flex-col md:gap-1">
          {links.map(({ to, label, end, icon }) => (
            <NavLink key={to} to={to} end={end} className={linkClass}>
              <Icon name={icon} />
              <span className="whitespace-nowrap">{label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>

      <main className="min-w-0 flex-1 px-4 py-7 sm:px-7 md:px-10 md:py-10">
        <Outlet context={{ users, currentUser, reloadUsers, notify }} />
      </main>

      <div role="status" className="pointer-events-none fixed inset-x-4 bottom-15 z-40 flex justify-center">
        {notice && (
          <p className="flex items-center gap-2 rounded-lg border border-ok bg-elevated px-4 py-3">
            <Icon name="ACTIVE" className="h-5 w-5 text-accent" />
            {notice.text}
          </p>
        )}
      </div>

      <StatusBar users={users} currentUser={currentUser} onOpenCommands={openCommands} />
      {commandsOpen && <CommandBar onClose={() => setCommandsOpen(false)} />}
    </div>
  )
}
