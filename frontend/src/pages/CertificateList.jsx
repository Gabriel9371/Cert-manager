import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useOutletContext, useSearchParams } from 'react-router-dom'
import Alert from '../components/Alert'
import Button from '../components/Button'
import ClientMessageDialog from '../components/ClientMessageDialog'
import ConfirmDialog from '../components/ConfirmDialog'
import Icon from '../components/Icon'
import PageHeader from '../components/PageHeader'
import StatusBadge from '../components/StatusBadge'
import { certificateService } from '../services/certificateService'
import { normalizeCnpj } from '../utils/cnpj'
import { deadlineLabel } from '../utils/deadline'
import { daysUntil, formatCnpj, formatDate, formatPhone } from '../utils/format'
import { CERTIFICATE_STATUS } from '../utils/status'

const PAGE_SIZE = 50

const controlClass =
  'min-h-11 rounded-lg border border-line bg-surface px-3 text-base text-fg placeholder:text-muted transition-colors hover:border-accent'

// Datas no formato ISO (2026-10-18) ordenam corretamente como texto,
// então localeCompare resolve sem precisar converter para Date.
const SORTERS = {
  'due-asc': (a, b) => (a.validUntil ?? '').localeCompare(b.validUntil ?? ''),
  'due-desc': (a, b) => (b.validUntil ?? '').localeCompare(a.validUntil ?? ''),
  name: (a, b) => a.companyName.localeCompare(b.companyName, 'pt-BR'),
}

// RENEWED não é mais atribuído pelo backend, então fica fora do filtro.
const FILTERS = ['EXPIRED', 'TO_RENEW', 'RENEWING', 'ACTIVE']

function RowActions({ certificate, onMessage, onDelete, className }) {
  const linkClass =
    'relative rounded-md px-2 py-1.5 text-accent underline decoration-muted underline-offset-4 transition-colors hover:bg-primary hover:text-white'

  return (
    <div className={className}>
      {certificate.status !== 'ACTIVE' && (
        <>
          <button type="button" onClick={() => onMessage(certificate)} className={linkClass}>
            Avisar
          </button>
          <Link
            to={`/certificados/${certificate.id}`}
            state={{ renew: true }}
            className={linkClass}
          >
            Renovar
          </Link>
        </>
      )}
      <Link to={`/certificados/${certificate.id}/editar`} className={linkClass}>
        Editar
      </Link>
      <button
        type="button"
        onClick={() => onDelete(certificate)}
        className="rounded-md px-2 py-1.5 text-danger transition-colors hover:bg-danger hover:text-bg"
      >
        Excluir
      </button>
    </div>
  )
}

function EmptyState({ title, description, children }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-line px-5 py-12 text-center">
      <h3 className="text-xl font-medium">{title}</h3>
      <p className="mt-2 max-w-md text-muted">{description}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">{children}</div>
    </div>
  )
}

export default function CertificateList() {
  const navigate = useNavigate()
  const { state } = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const [certificates, setCertificates] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  const [search, setSearch] = useState('')
  const requestedStatus = searchParams.get('status')
  const statusFilter = FILTERS.includes(requestedStatus) ? requestedStatus : 'ALL'
  const [sortBy, setSortBy] = useState('due-asc')
  const [limit, setLimit] = useState(PAGE_SIZE)

  const { notify } = useOutletContext()
  const [toMessage, setToMessage] = useState(null)
  const [toDelete, setToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [actionError, setActionError] = useState(null)

  function updateStatusFilter(status) {
    const nextParams = new URLSearchParams(searchParams)
    if (status === 'ALL') nextParams.delete('status')
    else nextParams.set('status', status)
    setSearchParams(nextParams, { replace: true })
    setLimit(PAGE_SIZE)
  }

  // "ignore" evita atualizar o estado de uma resposta antiga: o StrictMode
  // executa o efeito duas vezes em desenvolvimento, e o usuário pode sair da
  // página antes da resposta chegar.
  useEffect(() => {
    let ignore = false

    certificateService
      .list()
      .then((data) => {
        if (!ignore) setCertificates(data)
      })
      .catch(() => {
        if (!ignore)
          setError('Não foi possível carregar os certificados. Verifique se o servidor está ligado.')
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })

    return () => {
      ignore = true
    }
  }, [reloadKey])

  function retry() {
    setError(null)
    setLoading(true)
    setReloadKey((key) => key + 1)
  }

  const counts = useMemo(() => {
    const result = { ALL: certificates.length }
    for (const { status } of certificates) result[status] = (result[status] ?? 0) + 1
    return result
  }, [certificates])

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase()
    // Para casar CNPJ ignorando pontuação (e aceitando letras: CNPJ alfanumérico).
    const cnpjTerm = normalizeCnpj(search)

    return certificates
      .filter((c) => statusFilter === 'ALL' || c.status === statusFilter)
      .filter((c) => {
        if (!term) return true
        const byName = c.companyName.toLowerCase().includes(term)
        const byTradeName = (c.tradeName ?? '').toLowerCase().includes(term)
        const byCnpj = cnpjTerm !== '' && normalizeCnpj(c.cnpj).includes(cnpjTerm)
        return byName || byTradeName || byCnpj
      })
      .sort(SORTERS[sortBy])
  }, [certificates, search, statusFilter, sortBy])

  async function handleDelete() {
    setDeleting(true)
    setActionError(null)

    try {
      await certificateService.remove(toDelete.id)
      setCertificates((prev) => prev.filter((c) => c.id !== toDelete.id))
      notify('Certificado excluído.')
    } catch {
      setActionError(`Não foi possível excluir o certificado de ${toDelete.companyName}. Tente de novo.`)
    } finally {
      setDeleting(false)
      setToDelete(null)
    }
  }

  // Clicar em qualquer ponto da linha abre os detalhes, menos nos botões e
  // quando a pessoa está selecionando texto para copiar.
  function openFromRow(event, id) {
    if (event.target.closest('a, button')) return
    if (window.getSelection()?.toString()) return
    navigate(`/certificados/${id}`)
  }

  function handleSearchKeys(event) {
    if (event.key === 'Escape') event.currentTarget.blur()
    else if (event.key === 'Enter') document.querySelector('[data-row]')?.focus()
  }

  let content

  if (loading) {
    content = <p className="text-muted">Carregando certificados…</p>
  } else if (error) {
    content = <Alert onRetry={retry}>{error}</Alert>
  } else if (certificates.length === 0) {
    content = (
      <EmptyState
        title="Nenhum certificado cadastrado"
        description="Cadastre o primeiro ou traga todos de uma planilha para acompanhar os prazos."
      >
        <Button to="/certificados/novo" variant="primary">Novo certificado</Button>
        <Button to="/importacao">Importar planilha</Button>
      </EmptyState>
    )
  } else if (visible.length === 0) {
    content = (
      <EmptyState
        title="Nenhum certificado encontrado"
        description="Mude a busca ou limpe os filtros para ver os outros."
      >
        <Button
          onClick={() => {
            setSearch('')
            updateStatusFilter('ALL')
          }}
        >
          Limpar busca e filtros
        </Button>
      </EmptyState>
    )
  } else {
    content = (
      <>
        <table className="w-full text-left text-base">
          <thead className="hidden border-b-2 border-line text-sm text-muted lg:table-header-group">
            <tr>
              <th className="py-2 pl-3 pr-4 font-medium">Empresa</th>
              <th className="hidden px-4 py-2 font-medium xl:table-cell">CNPJ</th>
              <th className="px-4 py-2 font-medium">Vencimento</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="py-2 pl-4 pr-3 text-right font-medium">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {visible.slice(0, limit).map((c) => {
              const late = daysUntil(c.validUntil) < 0
              return (
                <tr
                  key={c.id}
                  onClick={(event) => openFromRow(event, c.id)}
                  className="cursor-pointer align-top transition-colors hover:bg-elevated has-[[data-row]:focus-visible]:bg-elevated"
                >
                  <td className="py-3 pl-3 pr-4">
                    <Link
                      to={`/certificados/${c.id}`}
                      data-row
                      className="font-medium underline-offset-4 hover:underline"
                    >
                      {c.companyName}
                    </Link>
                    {c.tradeName && <div className="text-sm text-muted">{c.tradeName}</div>}
                    <div className="text-sm text-muted">
                      {formatPhone(c.contactPhone)}
                    </div>
                    <div className="text-sm text-muted xl:hidden">{formatCnpj(c.cnpj)}</div>
                    <RowActions
                      certificate={c}
                      onMessage={setToMessage}
                      onDelete={setToDelete}
                      className="-ml-2 mt-1 flex flex-wrap lg:hidden"
                    />
                  </td>
                  <td className="hidden whitespace-nowrap px-4 py-3 text-muted xl:table-cell">
                    {formatCnpj(c.cnpj)}
                  </td>
                  <td className="py-3 pr-3 text-right lg:whitespace-nowrap lg:px-4 lg:text-left">
                    <div className="tabular-nums">{formatDate(c.validUntil)}</div>
                    <div className={`text-sm ${late ? 'text-danger' : 'text-muted'}`}>
                      {deadlineLabel(c.validUntil)}
                    </div>
                    <div className="mt-2 lg:hidden">
                      <StatusBadge status={c.status} />
                    </div>
                  </td>
                  <td className="hidden px-4 py-3 lg:table-cell">
                    <StatusBadge status={c.status} />
                  </td>
                  <td className="hidden whitespace-nowrap py-2 pl-4 pr-1 lg:table-cell">
                    <RowActions
                      certificate={c}
                      onMessage={setToMessage}
                      onDelete={setToDelete}
                      className="flex justify-end"
                    />
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>

        {visible.length > limit && (
          <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
            <p className="text-muted">
              Mostrando {limit} de {visible.length}
            </p>
            <Button onClick={() => setLimit((current) => current + PAGE_SIZE)}>
              Mostrar mais
            </Button>
          </div>
        )}
      </>
    )
  }

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title="Certificados">
        <Button to="/certificados/novo" variant="primary">Novo certificado</Button>
      </PageHeader>

      {certificates.length > 0 && (
        <div className="mb-6 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="search"
              autoFocus={Boolean(state?.focusSearch)}
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setLimit(PAGE_SIZE)
              }}
              onKeyDown={handleSearchKeys}
              placeholder="Buscar por empresa ou CNPJ"
              aria-label="Buscar por empresa ou CNPJ"
              className={`${controlClass} min-w-0 flex-1`}
            />
            <select
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value)}
              aria-label="Ordenar"
              className={controlClass}
            >
              <option value="due-asc">Vence primeiro</option>
              <option value="due-desc">Vence por último</option>
              <option value="name">Empresa (A–Z)</option>
            </select>
          </div>

          <div role="group" aria-label="Filtrar por status" className="flex flex-wrap gap-2">
            {['ALL', ...FILTERS].map((status) => {
              const selected = statusFilter === status
              const config = CERTIFICATE_STATUS[status]
              return (
                <button
                  key={status}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => updateStatusFilter(status)}
                  className={`inline-flex min-h-10 items-center gap-2 rounded-lg border px-3 transition-colors ${
                    selected
                      ? 'border-primary bg-primary font-medium text-white'
                      : 'border-line text-fg hover:bg-elevated'
                  }`}
                >
                  {config && <Icon
                      name={status}
                      className={`h-4 w-4 ${selected ? '' : config.text}`}
                    />}
                  {config?.label ?? 'Todos'}
                  <span className="tabular-nums">{counts[status] ?? 0}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {actionError && <Alert>{actionError}</Alert>}

      {content}

      {toMessage && (
        <ClientMessageDialog
          certificate={toMessage}
          onClose={() => setToMessage(null)}
        />
      )}

      {toDelete && (
        <ConfirmDialog
          title="Excluir certificado"
          message={`Excluir o certificado de ${toDelete.companyName}? Essa ação não pode ser desfeita.`}
          confirmLabel="Excluir"
          busyLabel="Excluindo…"
          busy={deleting}
          onConfirm={handleDelete}
          onCancel={() => setToDelete(null)}
        />
      )}
    </div>
  )
}
