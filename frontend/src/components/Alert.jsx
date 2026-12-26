import Button from './Button'

export default function Alert({ children, onRetry }) {
  return (
    <div
      role="alert"
      className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger bg-danger/10 px-4 py-3 text-base"
    >
      <p>{children}</p>
      {onRetry && <Button onClick={onRetry}>Tentar de novo</Button>}
    </div>
  )
}
