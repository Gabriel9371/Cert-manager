import { useEffect, useMemo, useState } from 'react'
import { auditLogService } from '../services/auditLogService'
import { formatCnpj } from '../utils/format'
import { statusLabel } from '../utils/status'

const ACTION_LABELS = {
  CREATED: 'Cadastro',
  UPDATED: 'Edição',
  STATUS_CHANGED: 'Mudança de status',
  RENEWED: 'Renovação',
  DELETED: 'Exclusão',
  IMPORT: 'Importação',
}

const controlClass =
  'rounded-lg border border-line bg-surface px-3 py-2.5 text-sm text-fg placeholder:text-muted transition focus:border-accent focus:outline-none'

function formatDateTime(value) {
  if (!value) return '—'
  return new Date(value.slice(0, 19)).toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  })
}

function formatDescription(log) {
  if (log.action !== 'STATUS_CHANGED') return log.description

  const transition = log.description.match(
    /^Status alterado de (\S+) para (\S+)$/,
  )
  if (!transition) return log.description

  return `Status alterado de ${statusLabel(transition[1])} para ${statusLabel(transition[2])}`
}

export default function AuditLogs() {
  const [logs, setLogs] = useState([])
  const [search, setSearch] = useState('')
  const [actionFilter, setActionFilter] = useState('ALL')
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
        if (!ignore) setError('Não foi possível carregar os logs.')
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })

    return () => {
      ignore = true
    }
  }, [reloadKey])

  const visibleLogs = useMemo(() => {
    const term = search.trim().toLocaleLowerCase('pt-BR')

    return logs.filter((log) => {
      if (actionFilter !== 'ALL' && log.action !== actionFilter) return false
      if (!term) return true

      return [
        ACTION_LABELS[log.action],
        log.certificateName,
        log.certificateCnpj,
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

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-8">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-accent">
          Auditoria
        </p>
        <h2 className="text-2xl font-semibold tracking-tight">Logs de atividade</h2>
        <p className="mt-2 text-sm text-muted">
          Ações recentes nos certificados, com data e usuário responsável.
        </p>
      </div>

      <div className="mb-4 flex flex-wrap gap-3">
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Buscar por certificado, CNPJ ou usuário"
          aria-label="Buscar nos logs"
          className={`${controlClass} min-w-64 flex-1`}
        />
        <select
          value={actionFilter}
          onChange={(event) => setActionFilter(event.target.value)}
          aria-label="Filtrar por tipo de ação"
          className={controlClass}
        >
          <option value="ALL">Todas as ações</option>
          {Object.entries(ACTION_LABELS).map(([action, label]) => (
            <option key={action} value={action}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-hidden rounded-xl border border-line bg-surface">
        {loading ? (
          <p className="p-5 text-sm text-muted">Carregando logs…</p>
        ) : error ? (
          <div className="p-5 text-sm">
            <p className="text-danger">{error}</p>
            <button
              type="button"
              onClick={retry}
              className="mt-3 rounded-md border border-line px-3 py-1.5 text-fg transition-colors hover:bg-elevated"
            >
              Tentar de novo
            </button>
          </div>
        ) : visibleLogs.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted">
            {logs.length === 0
              ? 'As atividades dos certificados aparecerão aqui.'
              : 'Nenhum log corresponde à busca.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-line bg-elevated/60 text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">Data</th>
                  <th className="px-4 py-3 font-medium">Ação</th>
                  <th className="px-4 py-3 font-medium">Certificado</th>
                  <th className="px-4 py-3 font-medium">Usuário</th>
                  <th className="px-4 py-3 font-medium">Detalhes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {visibleLogs.map((log) => (
                  <tr key={log.id} className="align-top">
                    <td className="whitespace-nowrap px-4 py-3 text-muted">
                      {formatDateTime(log.occurredAt)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-medium">
                      {ACTION_LABELS[log.action] ?? log.action}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium">
                        {log.action === 'IMPORT'
                          ? 'Lote de certificados'
                          : log.certificateName ?? 'Certificado excluído'}
                      </p>
                      <p className="mt-0.5 font-mono text-xs text-muted">
                        {formatCnpj(log.certificateCnpj)}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-muted">
                      {log.actorName ?? 'Não informado'}
                    </td>
                    <td className="px-4 py-3 text-muted">
                      {formatDescription(log)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="border-t border-line px-4 py-3 text-xs text-muted">
              Exibindo até 500 atividades mais recentes.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
