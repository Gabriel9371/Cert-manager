import { Link } from 'react-router-dom'

const VARIANTS = {
  primary: 'bg-primary font-medium text-white hover:bg-primary-soft',
  secondary: 'border border-line text-fg hover:border-accent hover:bg-elevated',
  danger: 'bg-danger font-medium text-bg hover:bg-danger/85',
}

// Com "to" vira link; sem, é um botão comum.
export default function Button({
  to,
  variant = 'secondary',
  className = '',
  type = 'button',
  ...props
}) {
  const classes = `inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-4 py-2 text-base transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${className}`

  if (to) return <Link to={to} className={classes} {...props} />
  return <button type={type} className={classes} {...props} />
}
