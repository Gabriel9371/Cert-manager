import { daysUntil, formatCurrency, formatDate } from './format'

// Preço usado quando o certificado não tem um valor de renovação cadastrado.
export const DEFAULT_RENEWAL_PRICE = 180

function greeting(hour) {
  if (hour >= 5 && hour < 12) return 'Bom dia'
  if (hour >= 12 && hour < 18) return 'Boa tarde'
  return 'Boa noite'
}

function deadlineText(days) {
  if (days === 0) return 'vence hoje'
  if (days === 1) return 'vence amanhã'
  return null
}

// Sugestão de mensagem para copiar. Nada é enviado pelo sistema.
export function buildClientMessage(certificate, now = new Date()) {
  const days = daysUntil(certificate.validUntil)
  const date = formatDate(certificate.validUntil)
  const company = certificate.tradeName || certificate.companyName
  const price = formatCurrency(certificate.renewalValue || DEFAULT_RENEWAL_PRICE)
  const expired = days < 0

  const situation = expired
    ? `Vi aqui que o certificado digital da empresa ${company} venceu no dia ${date}.`
    : `Vi aqui que o certificado digital da empresa ${company} ${deadlineText(days) ?? `vence no dia ${date}`}.`

  const reason = expired
    ? 'Sem ele não dá para emitir nota fiscal, então o ideal é renovar o quanto antes para você voltar a emitir normalmente.'
    : 'Sem ele não dá para emitir nota fiscal, então é bom já deixar renovado para suas emissões não pararem.'

  return [
    `${greeting(now.getHours())}, tudo bem? ${situation}`,
    reason,
    `A renovação está saindo por ${price}. Se estiver ok para você, já vejo os horários que temos disponíveis. Pode ser?`,
  ].join('\n\n')
}

// Link que só abre a conversa, sem texto. Devolve null se o número não servir.
export function whatsappUrl(phone) {
  const digits = (phone ?? '').replace(/\D/g, '')
  if (digits.length === 10 || digits.length === 11) return `https://wa.me/55${digits}`
  if (/^55\d{10,11}$/.test(digits)) return `https://wa.me/${digits}`
  return null
}
