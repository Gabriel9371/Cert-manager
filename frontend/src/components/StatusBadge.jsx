import { statusBadge, statusLabel } from '../utils/status'
import Icon from './Icon'

export default function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1 text-sm font-medium leading-none ${statusBadge(status)}`}
    >
      <Icon name={status} className="h-3.5 w-3.5" />
      {statusLabel(status)}
    </span>
  )
}
