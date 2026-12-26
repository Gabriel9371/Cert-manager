import { Link } from 'react-router-dom'
import { deadlineLabel } from '../utils/deadline'
import { daysUntil, formatDate } from '../utils/format'
import { CERTIFICATE_STATUS } from '../utils/status'

// Janela de um ano: três meses para trás, nove para a frente.
const PAST_DAYS = 90
const FUTURE_DAYS = 275
const TOTAL_DAYS = PAST_DAYS + FUTURE_DAYS

const toPercent = (days) =>
  Math.min(Math.max(((days + PAST_DAYS) / TOTAL_DAYS) * 100, 0), 100)

const TODAY = toPercent(0)

const ROW_GRID =
  'grid grid-cols-[minmax(0,1fr)_auto] gap-x-5 md:grid-cols-[13rem_minmax(0,1fr)_11rem]'

// Primeiro dia de cada mês dentro da janela.
function monthTicks() {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const ticks = []

  for (let offset = -3; offset <= 10; offset++) {
    const date = new Date(today.getFullYear(), today.getMonth() + offset, 1)
    const days = Math.round((date - today) / 86_400_000)
    if (days <= -PAST_DAYS || days >= FUTURE_DAYS - 12) continue
    ticks.push({
      key: `${date.getFullYear()}-${date.getMonth()}`,
      label: date.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''),
      left: toPercent(days),
    })
  }
  return ticks
}

// O certificado como sinal digital: alto enquanto vale, baixo depois que vence.
function Signal({ certificate }) {
  const { fill, border } =
    CERTIFICATE_STATUS[certificate.status] ?? CERTIFICATE_STATUS.ACTIVE
  const startDays = daysUntil(certificate.validFrom) ?? -PAST_DAYS
  const endDays = daysUntil(certificate.validUntil)

  const start = toPercent(startDays)
  const end = toPercent(endDays)
  const remainingStart = Math.max(start, TODAY)

  return (
    <div className="signal-sweep absolute inset-0">
      <div className="absolute inset-x-0 bottom-1.5 border-b-2 border-line" />

      {end > start && (
        <div
          className={`absolute bottom-1.5 top-2 border-t-2 ${border} ${startDays > -PAST_DAYS ? 'border-l-2' : ''} ${endDays < FUTURE_DAYS ? 'border-r-2' : ''}`}
          style={{ left: `${start}%`, width: `${end - start}%` }}
        >
          <div className={`h-full opacity-20 ${fill}`} />
        </div>
      )}

      {/* O que ainda resta de validade fica em cor cheia. */}
      {end > remainingStart && (
        <div
          className={`absolute bottom-1.5 top-2 ${fill}`}
          style={{ left: `${remainingStart}%`, width: `${end - remainingStart}%` }}
        />
      )}

      {endDays < 0 && (
        <div
          className="hatch-danger absolute bottom-1.5 top-2"
          style={{ left: `${end}%`, width: `${TODAY - end}%` }}
        />
      )}
    </div>
  )
}

function Axis() {
  return (
    <div aria-hidden="true" className="relative h-7 text-sm text-muted">
      {monthTicks().map(({ key, label, left }) =>
        // Perto de "hoje" o nome do mês ficaria por cima do rótulo.
        left > TODAY - 7 && left < TODAY + 7 ? null : (
          <span key={key} className="absolute top-0" style={{ left: `${left}%` }}>
            {label}
          </span>
        ),
      )}
      <span
        className="absolute top-0 -translate-x-1/2 rounded-md bg-fg px-1.5 font-medium text-bg"
        style={{ left: `${TODAY}%` }}
      >
        hoje
      </span>
    </div>
  )
}

function TodayLine() {
  return (
    <span
      className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-fg"
      style={{ left: `${TODAY}%` }}
    />
  )
}

// Um certificado só, em largura total: usado na tela de detalhes.
export function SingleSignal({ certificate }) {
  return (
    <div>
      <Axis />
      <div aria-hidden="true" className="relative h-16">
        {/* A chave refaz a animação quando a validade muda. */}
        <Signal
          key={`${certificate.validFrom}-${certificate.validUntil}`}
          certificate={certificate}
        />
        <TodayLine />
      </div>
    </div>
  )
}

export default function SignalChart({ certificates }) {
  return (
    <div>
      <div className={ROW_GRID}>
        <span className="hidden md:block" />
        <div className="col-span-2 md:col-span-1">
          <Axis />
        </div>
      </div>

      <ul>
        {certificates.map((certificate) => {
          const late = daysUntil(certificate.validUntil) < 0
          return (
            <li key={certificate.id}>
              <Link
                to={`/certificados/${certificate.id}`}
                data-row
                title={`${certificate.companyName}: vencimento em ${formatDate(certificate.validUntil)}`}
                className={`${ROW_GRID} items-center transition-colors hover:bg-elevated focus-visible:bg-elevated focus-visible:outline-offset-[-2px]`}
              >
                <span className="truncate py-1 font-medium md:pl-2">
                  {certificate.companyName}
                </span>
                <span className="relative order-last col-span-2 h-11 md:order-none md:col-span-1">
                  <Signal certificate={certificate} />
                  <TodayLine />
                </span>
                <span
                  className={`text-right text-sm md:pr-2 md:text-left ${late ? 'font-medium text-danger' : 'text-fg'}`}
                >
                  {deadlineLabel(certificate.validUntil)}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
