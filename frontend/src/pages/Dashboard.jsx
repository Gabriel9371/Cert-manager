import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import StatusBadge from '../components/StatusBadge'
import { certificateService } from '../services/certificateService'
import { userService } from '../services/userService'
import { todayISO } from '../utils/dates'
import { deadlineLabel } from '../utils/deadline'
import { formatDate } from '../utils/format'
import { CERTIFICATE_STATUS } from '../utils/status'

const statOrder = [
  { status: 'EXPIRED', accent: 'border-l-danger', description: 'Precisam de atenção' },
  { status: 'TO_RENEW', accent: 'border-l-warn', description: 'Vencem em até 30 dias' },
  { status: 'RENEWING', accent: 'border-l-info', description: 'Em processo de renovação' },
  { status: 'ACTIVE', accent: 'border-l-ok', description: 'Fora da janela de renovação' },
]

export default function Dashboard() {
  const [certificates, setCertificates] = useState([])
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let ignore = false

    Promise.all([certificateService.list(), userService.list()])
      .then(([certificateList, userList]) => {
        if (ignore) return
        setCertificates(certificateList)
        setUsers(userList)
      })
      .catch(() => {
        if (!ignore) setError('Não foi possível carregar o painel.')
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })

    return () => {
      ignore = true
    }
  }, [reloadKey])

  const stats = useMemo(
    () =>
      statOrder.map(({ status, accent, description }) => ({
        status,
        accent,
        description,
        count: certificates.filter((certificate) => certificate.status === status).length,
      })),
    [certificates],
  )

  const upcoming = useMemo(
    () =>
      certificates
        .filter((certificate) => certificate.validUntil >= todayISO())
        .sort((a, b) => (a.validUntil ?? '').localeCompare(b.validUntil ?? ''))
        .slice(0, 5),
    [certificates],
  )

  const hasUsers = users.length > 0
  const hasCertificates = certificates.length > 0

  return (
    <div className="mx-auto max-w-7xl">
      <section className="relative mb-7 overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-[#173d35] via-[#205747] to-[#347361] px-6 py-7 text-white shadow-xl shadow-[#173d35]/10 sm:px-8 sm:py-9">
        <div aria-hidden="true" className="absolute -right-12 -top-20 h-64 w-64 rounded-full border border-white/10" />
        <div aria-hidden="true" className="absolute -right-1 -top-9 h-44 w-44 rounded-full border border-white/10" />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#e5ca8a]">Painel de acompanhamento</p>
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Certificados sob controle.</h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-emerald-50/80 sm:text-base">
              Veja o que precisa de atenção e acompanhe cada renovação em um só lugar.
            </p>
          </div>
          <Link
            to={!loading && !error && !hasUsers ? '/usuarios' : '/certificados/novo'}
            className="inline-flex items-center gap-2 rounded-xl bg-[#f7f3e7] px-4 py-3 text-sm font-semibold text-[#173d35] shadow-md transition hover:bg-white"
          >
            {!loading && !error && !hasUsers ? 'Cadastrar primeiro usuário' : 'Novo certificado'}
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

      {error && (
        <div role="alert" className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/25 bg-danger/5 px-4 py-3 text-sm text-danger">
          <p>{error}</p>
          <button
            type="button"
            onClick={() => {
              setError(null)
              setLoading(true)
              setReloadKey((key) => key + 1)
            }}
            className="rounded-lg border border-danger/25 px-3 py-1.5 font-medium transition hover:bg-danger/5"
          >
            Tentar novamente
          </button>
        </div>
      )}

      {!loading && !error && (!hasUsers || !hasCertificates) && (
        <section className="mb-7 rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-6">
          <div className="mb-5">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">Comece por aqui</p>
            <h3 className="mt-1 text-lg font-semibold">Configure seu espaço em dois passos</h3>
            <p className="mt-1 text-sm text-muted">Assim você consegue registrar certificados e identificar quem acompanha cada ação.</p>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <div className={`rounded-xl border p-4 ${hasUsers ? 'border-ok/25 bg-ok/5' : 'border-line bg-bg'}`}>
              <div className="flex items-start gap-3">
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${hasUsers ? 'bg-ok/15 text-ok' : 'bg-elevated text-muted'}`}>
                  {hasUsers ? '✓' : '1'}
                </span>
                <div className="min-w-0 flex-1">
                  <h4 className="text-sm font-semibold">Cadastre uma pessoa</h4>
                  <p className="mt-1 text-xs leading-5 text-muted">Use o nome de quem registra certificados e renovações.</p>
                  {!hasUsers && (
                    <Link to="/usuarios" className="mt-3 inline-flex text-sm font-semibold text-accent hover:underline">
                      Ir para usuários <span className="ml-1" aria-hidden="true">→</span>
                    </Link>
                  )}
                </div>
              </div>
            </div>
            <div className={`rounded-xl border p-4 ${hasCertificates ? 'border-ok/25 bg-ok/5' : 'border-line bg-bg'}`}>
              <div className="flex items-start gap-3">
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${hasCertificates ? 'bg-ok/15 text-ok' : 'bg-elevated text-muted'}`}>
                  {hasCertificates ? '✓' : '2'}
                </span>
                <div className="min-w-0 flex-1">
                  <h4 className="text-sm font-semibold">Registre seu primeiro certificado</h4>
                  <p className="mt-1 text-xs leading-5 text-muted">Informe a empresa, o emissor e as datas de validade.</p>
                  {hasUsers ? (
                    !hasCertificates && (
                      <Link to="/certificados/novo" className="mt-3 inline-flex text-sm font-semibold text-accent hover:underline">
                        Cadastrar certificado <span className="ml-1" aria-hidden="true">→</span>
                      </Link>
                    )
                  ) : (
                    <p className="mt-3 text-xs font-medium text-muted">Disponível depois do cadastro de uma pessoa.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      <section aria-label="Resumo por status" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ status, accent, description, count }) => (
          <Link
            key={status}
            to={`/certificados?status=${status}`}
            className={`group rounded-xl border border-line border-l-4 ${accent} bg-surface p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md`}
          >
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-fg">{CERTIFICATE_STATUS[status].label}</span>
              <StatusBadge status={status} />
            </div>
            <p className="mt-5 text-3xl font-semibold tracking-tight tabular-nums">{loading ? '—' : count}</p>
            <p className="mt-1 text-xs text-muted">{description}</p>
          </Link>
        ))}
      </section>

      <section className="mt-7 overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
          <div>
            <h3 className="font-semibold">Próximos vencimentos</h3>
            <p className="mt-1 text-xs text-muted">Os certificados com vencimento mais próximo aparecem primeiro.</p>
          </div>
          <Link to="/certificados" className="rounded-lg px-3 py-2 text-sm font-semibold text-accent transition hover:bg-elevated">
            Ver certificados <span aria-hidden="true">→</span>
          </Link>
        </div>
        {loading ? (
          <p className="px-5 py-8 text-sm text-muted sm:px-6">Carregando vencimentos…</p>
        ) : upcoming.length === 0 ? (
          <div className="px-5 py-9 text-center sm:px-6">
            <p className="text-sm font-medium text-fg">{hasCertificates ? 'Nenhum vencimento futuro encontrado.' : 'Seus próximos vencimentos aparecerão aqui.'}</p>
            <p className="mt-1 text-xs text-muted">{hasCertificates ? 'Confira os certificados vencidos nos indicadores acima.' : 'Cadastre um certificado para começar a acompanhar os prazos.'}</p>
          </div>
        ) : (
          <div className="divide-y divide-line">
            {upcoming.map((certificate) => (
              <Link
                key={certificate.id}
                to={`/certificados/${certificate.id}`}
                className="group flex flex-wrap items-center justify-between gap-3 px-5 py-4 transition hover:bg-elevated/60 sm:px-6"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{certificate.companyName}</p>
                  <p className="mt-1 text-xs text-muted">{formatDate(certificate.validUntil)} · {deadlineLabel(certificate.validUntil)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={certificate.status} />
                  <span className="hidden text-muted transition group-hover:text-accent sm:inline" aria-hidden="true">→</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
