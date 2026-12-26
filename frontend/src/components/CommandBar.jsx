import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

const COMMANDS = [
  { name: 'painel', label: 'Abrir o painel', to: '/' },
  { name: 'certificados', label: 'Ver todos os certificados', to: '/certificados' },
  { name: 'novo', label: 'Cadastrar certificado', to: '/certificados/novo' },
  { name: 'vencidos', label: 'Ver só os vencidos', to: '/certificados?status=EXPIRED' },
  { name: 'renovar', label: 'Ver os que estão a renovar', to: '/certificados?status=TO_RENEW' },
  { name: 'renovando', label: 'Ver os que estão em renovação', to: '/certificados?status=RENEWING' },
  { name: 'ativos', label: 'Ver só os ativos', to: '/certificados?status=ACTIVE' },
  { name: 'importar', label: 'Importar planilha', to: '/importacao' },
  { name: 'usuarios', label: 'Gerenciar usuários', to: '/usuarios' },
  { name: 'logs', label: 'Ver logs de atividade', to: '/logs' },
]

// "Usuários" -> "usuarios": a busca não depende de acento.
const plain = (text) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export default function CommandBar({ onClose }) {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)

  const term = plain(query.replace(/^:/, '').trim())
  const matches = COMMANDS.filter(
    ({ name, label }) => name.includes(term) || plain(label).includes(term),
  )

  function run(command) {
    onClose()
    navigate(command.to)
  }

  function handleKeyDown(event) {
    if (event.key === 'Escape') onClose()
    else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const step = event.key === 'ArrowDown' ? 1 : -1
      if (matches.length) setIndex((index + step + matches.length) % matches.length)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      if (term === 'q') onClose() // sair do vim é fácil
      else if (matches[index]) run(matches[index])
    } else if (event.key === 'Tab') event.preventDefault()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end bg-black/70 md:items-start md:justify-center md:p-4 md:pt-[14vh]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Comandos"
        className="w-full border border-primary bg-surface md:max-w-xl md:rounded-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-line px-4">
          <span aria-hidden="true" className="text-xl text-accent">:</span>
          <input
            autoFocus
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls="command-list"
            aria-activedescendant={matches[index] ? `command-${matches[index].name}` : undefined}
            aria-label="O que você quer fazer?"
            placeholder="O que você quer fazer?"
            autoComplete="off"
            spellCheck="false"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setIndex(0)
            }}
            onKeyDown={handleKeyDown}
            className="w-full bg-transparent py-4 text-lg placeholder:text-muted focus:outline-none"
          />
        </div>

        <ul id="command-list" role="listbox" aria-label="Comandos" className="max-h-[50vh] overflow-y-auto p-2">
          {matches.map((command, position) => (
            <li
              key={command.name}
              id={`command-${command.name}`}
              role="option"
              aria-selected={position === index}
              onMouseMove={() => setIndex(position)}
              onClick={() => run(command)}
              className={`flex cursor-pointer items-baseline justify-between gap-4 rounded-lg px-3 py-2.5 ${
                position === index ? 'bg-primary text-white' : 'text-fg'
              }`}
            >
              <span>{command.label}</span>
              <span className={position === index ? 'text-white' : 'text-muted'}>
                :{command.name}
              </span>
            </li>
          ))}
          {matches.length === 0 && (
            <li className="px-3 py-3 text-muted">Nenhum comando com esse nome.</li>
          )}
        </ul>
      </div>
    </div>
  )
}
