// Fonte única dos status: rótulo em português e classes de cor.
// As cores vêm dos tokens definidos no index.css (@theme).
// "badge" é cheio no que pede ação e suave no que está sob controle.
export const CERTIFICATE_STATUS = {
  ACTIVE: {
    label: 'Ativo',
    badge: 'bg-ok/20 text-accent',
    text: 'text-ok',
    fill: 'bg-ok',
    border: 'border-ok',
  },
  TO_RENEW: {
    label: 'A renovar',
    badge: 'bg-warn text-bg',
    text: 'text-warn',
    fill: 'bg-warn',
    border: 'border-warn',
  },
  RENEWING: {
    label: 'Em renovação',
    badge: 'bg-info/20 text-info',
    text: 'text-info',
    fill: 'bg-info',
    border: 'border-info',
  },
  EXPIRED: {
    label: 'Vencido',
    badge: 'bg-danger text-bg',
    text: 'text-danger',
    fill: 'bg-danger',
    border: 'border-danger',
  },
  RENEWED: {
    label: 'Renovado',
    badge: 'bg-accent/15 text-accent',
    text: 'text-accent',
    fill: 'bg-accent',
    border: 'border-accent',
  },
}

export const USER_ROLES = {
  ADMIN: 'Administrador',
  USER: 'Usuário',
}

export const statusLabel = (status) =>
  CERTIFICATE_STATUS[status]?.label ?? status

export const statusBadge = (status) =>
  CERTIFICATE_STATUS[status]?.badge ?? 'bg-elevated text-muted'
