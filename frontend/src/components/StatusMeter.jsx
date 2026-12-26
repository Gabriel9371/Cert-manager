import { Link } from 'react-router-dom'
import { CERTIFICATE_STATUS } from '../utils/status'
import Icon from './Icon'

const ORDER = ['EXPIRED', 'TO_RENEW', 'RENEWING', 'ACTIVE']

// Uma barra só, dividida na proporção de cada status, como o medidor do htop.
export default function StatusMeter({ counts }) {
  return (
    <section aria-label="Certificados por status">
      <div aria-hidden="true" className="flex h-4 gap-0.5 overflow-hidden rounded-md">
        {ORDER.filter((status) => counts[status] > 0).map((status) => (
          <div
            key={status}
            className={`min-w-2 ${CERTIFICATE_STATUS[status].fill}`}
            style={{ flexGrow: counts[status], flexBasis: 0 }}
          />
        ))}
      </div>

      <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 lg:grid-cols-4">
        {ORDER.map((status) => {
          const { label, text } = CERTIFICATE_STATUS[status]
          return (
            <li key={status}>
              <Link
                to={`/certificados?status=${status}`}
                className="-mx-2 flex items-center gap-2.5 rounded-lg px-2 py-2 transition-colors hover:bg-elevated"
              >
                <Icon name={status} className={`h-5 w-5 ${text}`} />
                <span className="text-2xl font-bold leading-none tabular-nums">
                  {counts[status]}
                </span>
                <span className="text-base">{label}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
