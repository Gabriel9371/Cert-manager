import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Alert from '../components/Alert'
import Button from '../components/Button'
import PageHeader from '../components/PageHeader'
import SignalChart from '../components/SignalChart'
import StatusMeter from '../components/StatusMeter'
import { certificateService } from '../services/certificateService'
import { userService } from '../services/userService'
import { daysUntil } from '../utils/format'

const CHART_ROWS = 8

// O título do painel é a própria situação, em vez de uma frase de efeito.
function headline(counts) {
  const parts = []
  if (counts.EXPIRED > 0)
    parts.push(`${counts.EXPIRED} ${counts.EXPIRED === 1 ? 'vencido' : 'vencidos'}`)
  if (counts.TO_RENEW > 0) parts.push(`${counts.TO_RENEW} a renovar`)
  return parts.length > 0 ? parts.join(', ') : 'Tudo em dia'
}

function SetupStep({ number, done, title, description, children }) {
  return (
    <li className="flex gap-4 py-5">
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-lg font-bold ${
          done ? 'bg-ok text-bg' : 'bg-elevated text-accent'
        }`}
      >
        {number}
      </span>
      <div>
        <h3 className="text-lg font-medium">
          {title}
          {done && <span className="text-ok"> (feito)</span>}
        </h3>
        <p className="mt-1 text-muted">{description}</p>
        {children && <div className="mt-4">{children}</div>}
      </div>
    </li>
  )
}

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
        if (!ignore)
          setError('Não foi possível carregar o painel. Verifique se o servidor está ligado.')
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })

    return () => {
      ignore = true
    }
  }, [reloadKey])

  const counts = useMemo(() => {
    const result = { EXPIRED: 0, TO_RENEW: 0, RENEWING: 0, ACTIVE: 0 }
    for (const { status } of certificates) {
      if (status in result) result[status] += 1
    }
    return result
  }, [certificates])

  // Os mais próximos de hoje, para os dois lados: quem venceu há pouco (mesmo
  // que esteja em renovação) importa tanto quanto quem está para vencer.
  const nearest = useMemo(
    () =>
      certificates
        .filter((certificate) => certificate.validUntil)
        .map((certificate) => ({ certificate, days: daysUntil(certificate.validUntil) }))
        .sort((a, b) => Math.abs(a.days) - Math.abs(b.days))
        .slice(0, CHART_ROWS)
        .sort((a, b) => a.days - b.days)
        .map(({ certificate }) => certificate),
    [certificates],
  )

  function retry() {
    setError(null)
    setLoading(true)
    setReloadKey((key) => key + 1)
  }

  if (loading) return <p className="text-muted">Carregando painel…</p>

  if (error) {
    return (
      <div className="mx-auto max-w-7xl">
        <PageHeader title="Painel" />
        <Alert onRetry={retry}>{error}</Alert>
      </div>
    )
  }

  if (users.length === 0 || certificates.length === 0) {
    const hasUsers = users.length > 0
    const hasCertificates = certificates.length > 0

    return (
      <div className="mx-auto max-w-3xl">
        <PageHeader
          title="Vamos começar"
          description={
            hasUsers || hasCertificates
              ? 'Falta só um cadastro para o painel mostrar os vencimentos.'
              : 'Faltam dois cadastros para o painel mostrar os vencimentos.'
          }
        />
        <ol className="divide-y divide-line border-y border-line">
          <SetupStep
            number="1"
            done={hasUsers}
            title="Cadastre uma pessoa"
            description="O nome dela identifica quem registrou cada certificado."
          >
            {!hasUsers && (
              <Button to="/usuarios" variant="primary">Cadastrar pessoa</Button>
            )}
          </SetupStep>
          <SetupStep
            number="2"
            done={hasCertificates}
            title="Registre os certificados"
            description="Cadastre um por um ou traga todos de uma planilha."
          >
            {hasUsers && !hasCertificates && (
              <div className="flex flex-wrap gap-2">
                <Button to="/certificados/novo" variant="primary">Novo certificado</Button>
                <Button to="/importacao">Importar planilha</Button>
              </div>
            )}
          </SetupStep>
        </ol>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title={headline(counts)}>
        <Button to="/certificados/novo" variant="primary">Novo certificado</Button>
      </PageHeader>

      <StatusMeter counts={counts} />

      <section className="mt-10">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
          <div>
            <h3 className="text-xl font-medium">Vencimentos mais perto de hoje</h3>
            <p className="mt-1 max-w-[70ch] text-muted">
              A faixa colorida é o tempo de validade. O trecho listrado mostra há
              quanto tempo o certificado está vencido.
            </p>
          </div>
          <Link
            to="/certificados"
            className="text-accent underline underline-offset-4 hover:text-accent-soft"
          >
            Ver todos os certificados
          </Link>
        </div>
        <SignalChart certificates={nearest} />
      </section>
    </div>
  )
}
