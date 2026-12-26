import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

// Move o foco real entre os links marcados com data-row. Como é foco de
// verdade, o Enter já abre o item e leitores de tela acompanham.
function moveRow(step) {
  const rows = [...document.querySelectorAll('[data-row]')]
  if (rows.length === 0) return

  const current = rows.indexOf(document.activeElement)
  const next =
    current === -1
      ? step > 0 ? 0 : rows.length - 1
      : Math.min(Math.max(current + step, 0), rows.length - 1)

  rows[next].focus({ preventScroll: true })
  rows[next].scrollIntoView({ block: 'center' })
}

// Atalhos no espírito do vim. São um extra: tudo funciona também com o mouse.
export function useShortcuts({ onOpenCommands }) {
  const navigate = useNavigate()

  useEffect(() => {
    function onKeyDown(event) {
      if (event.ctrlKey || event.metaKey || event.altKey) return
      if (event.target.closest?.('input, textarea, select')) return
      if (document.querySelector('dialog[open], [role="dialog"]')) return

      switch (event.key) {
        case ':':
          event.preventDefault()
          onOpenCommands()
          break
        case '/': {
          event.preventDefault()
          const search = document.querySelector('main input[type="search"]')
          if (search) search.focus()
          else if (!document.querySelector('main form'))
            navigate('/certificados', { state: { focusSearch: true } })
          break
        }
        case 'j':
          moveRow(1)
          break
        case 'k':
          moveRow(-1)
          break
        case 'n':
          // Com um formulário aberto, sair da tela perderia o que foi digitado.
          if (!document.querySelector('main form')) {
            event.preventDefault()
            navigate('/certificados/novo')
          }
          break
        default:
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [navigate, onOpenCommands])
}
