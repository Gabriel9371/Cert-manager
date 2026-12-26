import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Alert from '../components/Alert'
import Button from '../components/Button'
import PageHeader from '../components/PageHeader'
import { auditLogService } from '../services/auditLogService'
import { normalizeCnpj } from '../utils/cnpj'
import { formatCnpj, parseLocalDateTime } from '../utils/format'
import { statusLabel } from '../utils/status'

const PAGE_SIZE = 50

const ACTION_LABELS = {
  CREATED: 'Cadastro',
  UPDATED: 'Edição',
  STATUS_CHANGED: 'Mudança de status',
  RENEWED: 'Renovação',
  DELETED: 'Exclusão',
  IMPORT: 'Importação',
}

const controlClass =
  'min-h-11 rounded-lg border border-line bg-surface px-3 text-fg placeholder:text-muted transition-colors hover:border-accent'

// O backend grava os códigos (TO_RENEW) e datas ISO dentro do texto.
function formatDescription(log) {
  return (log.description ?? '')
    .replace(/\b(ACTIVE|TO_RENEW|RENEWING|EXPIRED|RENEWED)\b/g, (code) => statusLabel(code))
    .replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g, '$3/$2/$1')
}

const formatDay = (date) =>
  date.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

// A lista já vem do mais novo para o mais antigo; aqui só separa por dia.
function groupByDay(logs) {
  const groups = []
  for (const log of logs) {
    const date = parseLocalDateTime(log.occurredAt)
    const day = date ? formatDay(date) : 'Sem data'
    if (groups.at(-1)?.day !== day) groups.push({ day, logs: [] })
    groups.at(-1).logs.push(log)
  }
  return groups
}

function LogEntry({ log, deleted }) {
  const time = parseLocalDateTime(log.occurredAt)?.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  })
  const name =
    log.action === 'IMPORT' ? 'Lote de certificados' : log.certificateName ?? 'Certificado'

  return (
    <li className="grid gap-x-5 gap-y-1 px-3 py-3 transition-colors hover:bg-elevated md:grid-cols-[3.5rem_11rem_minmax(0,1fr)_10rem]">
      <span className="text-muted tabular-nums">{time}</span>
      <span className="font-medium">{ACTION_LABELS[log.action] ?? log.action}</span>
      <div className="min-w-0">
        {log.certificateId && !deleted ? (
          <Link
            to={`/certificados/${log.certificateId}`}
            data-row
            className="underline decoration-line underline-offset-4 hover:decoration-accent"
          >
            {name}
          </Link>
        ) : (
          <span>{name}</span>
        )}
        {log.certificateCnpj && (
          <span className="ml-3 whitespace-nowrap text-sm text-muted">
            {formatCnpj(log.certificateCnpj)}
          </span>
        )}
        <p className="text-sm text-muted">{formatDescription(log)}</p>
      </div>
      <span className="text-muted md:text-right">{log.actorName ?? 'Não informado'}</span>
    </li>
  )
}

export default function AuditLogs() {
  const [logs, setLogs] = useState([])
  const [search, setSearch] = useState('')
  const [actionFilter, setActionFilter] = useState('ALL')
  const [limit, setLimit] = useState(PAGE_SIZE)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let ignore = false

    auditLogService
      .list()
      .then((data) => {
        if (!ignore) setLogs(data)
      })
      .catch(() => {
        if (!ignore)
          setError('Não foi possível carregar os logs. Verifique se o servidor está ligado.')
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })

    return () => {
      ignore = true
    }
  }, [reloadKey])

  // Certificados excluídos não têm mais tela para abrir.
  const deletedIds = useMemo(
    () =>
      new Set(
        logs.filter((log) => log.action === 'DELETED').map((log) => log.certificateId),
      ),
    [logs],
  )

  const visibleLogs = useMemo(() => {
    const term = search.trim().toLocaleLowerCase('pt-BR')
    const cnpjTerm = normalizeCnpj(search)

    return logs.filter((log) => {
      if (actionFilter !== 'ALL' && log.action !== actionFilter) return false
      if (!term) return true
      if (cnpjTerm && normalizeCnpj(log.certificateCnpj).includes(cnpjTerm)) return true

      return [
        ACTION_LABELS[log.action],
        log.certificateName,
        log.actorName,
        formatDescription(log),
      ]
        .filter(Boolean)
        .some((value) => value.toLocaleLowerCase('pt-BR').includes(term))
    })
  }, [logs, search, actionFilter])

  function retry() {
    setError(null)
    setLoading(true)
    setReloadKey((key) => key + 1)
  }

  let content
  if (loading) content = <p className="text-muted">Carregando logs…</p>
  else if (error) content = <Alert onRetry={retry}>{error}</Alert>
  else if (visibleLogs.length === 0)
    content = (
      <p className="border-t border-line py-8 text-muted">
        {logs.length === 0
          ? 'Nada registrado ainda. Cadastros, edições e renovações aparecem aqui.'
          : 'Nenhum registro encontrado. Mude a busca ou o tipo de ação.'}
      </p>
    )
  else
    content = (
      <>
        {groupByDay(visibleLogs.slice(0, limit)).map(({ day, logs: dayLogs }) => (
          <section key={day} className="mb-8">
            <h3 className="border-b-2 border-line px-3 pb-2 font-medium text-accent first-letter:uppercase">
              {day}
            </h3>
            <ul className="divide-y divide-line">
              {dayLogs.map((log) => (
                <LogEntry key={log.id} log={log} deleted={deletedIds.has(log.certificateId)} />
              ))}
            </ul>
          </section>
        ))}
        {visibleLogs.length > limit && (
          <div className="flex flex-wrap items-center justify-center gap-4">
            <p className="text-muted">Mostrando {limit} de {visibleLogs.length}</p>
            <Button onClick={() => setLimit((current) => current + PAGE_SIZE)}>
              Mostrar mais
            </Button>
          </div>
        )}
      </>
    )

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Logs"
        description="As 500 atividades mais recentes nos certificados."
      />

      <div className="mb-7 flex flex-col gap-3 sm:flex-row">
        <input
          type="search"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value)
            setLimit(PAGE_SIZE)
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') event.currentTarget.blur()
          }}
          placeholder="Buscar por certificado, CNPJ ou usuário"
          aria-label="Buscar nos logs"
          className={`${controlClass} min-w-0 flex-1`}
        />
        <select
          value={actionFilter}
          onChange={(event) => {
            setActionFilter(event.target.value)
            setLimit(PAGE_SIZE)
          }}
          aria-label="Filtrar por tipo de ação"
          className={controlClass}
        >
          <option value="ALL">Todas as ações</option>
          {Object.entries(ACTION_LABELS).map(([action, label]) => (
            <option key={action} value={action}>{label}</option>
          ))}
        </select>
      </div>

      {content}
    </div>
  )
}
