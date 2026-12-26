import { useRef, useState } from 'react'
import { buildClientMessage, whatsappUrl } from '../utils/clientMessage'
import { formatPhone } from '../utils/format'
import Button from './Button'
import Dialog from './Dialog'

const linkButton =
  'inline-flex min-h-10 items-center justify-center rounded-lg border border-line px-4 py-2 transition-colors hover:border-accent hover:bg-elevated'

export default function ClientMessageDialog({ certificate, onClose }) {
  const textRef = useRef(null)
  const [message, setMessage] = useState(() => buildClientMessage(certificate))
  const [copyState, setCopyState] = useState('idle')
  const url = whatsappUrl(certificate.contactPhone)

  async function copy() {
    try {
      await navigator.clipboard.writeText(message)
      setCopyState('copied')
    } catch {
      // Sem acesso à área de transferência: deixa tudo selecionado para o Ctrl+C.
      textRef.current.focus()
      textRef.current.select()
      setCopyState('failed')
    }
  }

  return (
    <Dialog title="Avisar cliente" onClose={onClose}>
      <p className="mt-2 text-muted">
        {certificate.companyName}, {formatPhone(certificate.contactPhone)}
      </p>

      <label htmlFor="client-message" className="mb-1.5 mt-5 block font-medium">
        Sugestão de mensagem
      </label>
      <textarea
        ref={textRef}
        id="client-message"
        rows={10}
        value={message}
        onChange={(event) => {
          setMessage(event.target.value)
          setCopyState('idle')
        }}
        className="w-full resize-y rounded-lg border border-line bg-bg px-3 py-2.5 leading-relaxed hover:border-accent"
      />
      <p role="status" className="mt-1.5 min-h-6 text-sm text-muted">
        {copyState === 'copied' && 'Mensagem copiada. Agora é só colar na conversa.'}
        {copyState === 'failed' && 'Não deu para copiar sozinho. O texto está selecionado: use Ctrl+C.'}
        {copyState === 'idle' && 'Você pode ajustar o texto antes de copiar.'}
      </p>

      {!url && (
        <p className="mt-3 text-sm text-warn">
          O número cadastrado não é válido para o WhatsApp. Corrija em Editar.
        </p>
      )}

      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <Button onClick={onClose}>Fechar</Button>
        {url && (
          <a href={url} target="_blank" rel="noreferrer" className={linkButton}>
            Abrir WhatsApp
          </a>
        )}
        <Button variant="primary" onClick={copy} data-autofocus>
          {copyState === 'copied' ? 'Copiada' : 'Copiar mensagem'}
        </Button>
      </div>
    </Dialog>
  )
}
