import { useEffect, useState } from 'react'
import { Link, useLocation, useOutletContext, useParams } from 'react-router-dom'
import ActorNotice from '../components/ActorNotice'
import Alert from '../components/Alert'
import Button from '../components/Button'
import ClientMessageDialog from '../components/ClientMessageDialog'
import Field from '../components/Field'
import PageHeader from '../components/PageHeader'
import { SingleSignal } from '../components/SignalChart'
import StatusBadge from '../components/StatusBadge'
import { certificateService } from '../services/certificateService'
import { addYearsISO, todayISO } from '../utils/dates'
import { deadlineLabel } from '../utils/deadline'
import { extractError } from '../utils/errors'
import {
  daysUntil,
  formatCnpj,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatPhone,
} from '../utils/format'

function initialRenewValues(certificate) {
  const today = todayISO()
  return {
    validFrom: today,
    validUntil: addYearsISO(today, 1),
    renewalValue: String(certificate.renewalValue ?? ''),
  }
}

function validateRenewal(values) {
  const errors = {}
  if (!values.validFrom) errors.validFrom = 'Informe a data de início.'
  if (!values.validUntil) errors.validUntil = 'Informe o novo vencimento.'
  else if (values.validFrom && values.validUntil <= values.validFrom)
    errors.validUntil = 'O vencimento deve ser depois do início.'
  if (values.renewalValue !== '' && !(Number(values.renewalValue) >= 0))
    errors.renewalValue = 'Informe um valor de zero para cima.'
  return errors
}

function Group({ title, children }) {
  return (
    <section className="border-t border-line pt-4">
      <h3 className="mb-3 text-lg font-medium">{title}</h3>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2">{children}</dl>
    </section>
  )
}

function Item({ label, children }) {
  return (
    <>
      <dt className="text-muted">{label}</dt>
      <dd className="break-words">{children}</dd>
    </>
  )
}

export default function CertificateDetail() {
  const { id } = useParams()
  const { state } = useLocation()
  const { users, currentUser, notify } = useOutletContext()
  const openRenewal = Boolean(state?.renew)

  const [certificate, setCertificate] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState(null)
  const [showMessage, setShowMessage] = useState(false)

  // null = formulário de renovação fechado.
  const [renewValues, setRenewValues] = useState(null)
  const [renewErrors, setRenewErrors] = useState({})

  // O "ignore" descarta respostas de uma requisição que já ficou para trás.
  useEffect(() => {
    let ignore = false

    certificateService
      .getById(id)
      .then((data) => {
        if (ignore) return
        setCertificate(data)
        if (openRenewal) setRenewValues(initialRenewValues(data))
      })
      .catch((err) => {
        if (ignore) return
        const { message, status } = extractError(err)
        setLoadError(
          status === 404
            ? 'Certificado não encontrado. Ele pode ter sido excluído.'
            : message,
        )
      })

    return () => {
      ignore = true
    }
  }, [id, openRenewal])

  async function changeStatus(status) {
    setBusy(true)
    setActionError(null)

    try {
      const updated = await certificateService.updateStatus(id, {
        status,
        changedByUserId: currentUser.id,
      })
      setCertificate(updated)
      notify(
        status === 'RENEWING'
          ? 'Certificado marcado como em renovação.'
          : 'Renovação cancelada.',
      )
    } catch (err) {
      setActionError(extractError(err).message)
    } finally {
      setBusy(false)
    }
  }

  function setRenewField(name, value) {
    setRenewValues((prev) => ({ ...prev, [name]: value }))
    setRenewErrors((prev) => ({ ...prev, [name]: undefined }))
  }

  function closeRenewal() {
    setRenewValues(null)
    setRenewErrors({})
    setActionError(null)
  }

  async function handleRenew(event) {
    event.preventDefault()

    const found = validateRenewal(renewValues)
    setRenewErrors(found)
    if (Object.keys(found).length > 0) return

    setBusy(true)
    setActionError(null)

    try {
      const updated = await certificateService.renew(id, {
        validFrom: renewValues.validFrom,
        validUntil: renewValues.validUntil,
        renewalValue:
          renewValues.renewalValue === '' ? null : Number(renewValues.renewalValue),
        renewedByUserId: currentUser.id,
      })
      setCertificate(updated)
      closeRenewal()
      notify(`Certificado renovado até ${formatDate(updated.validUntil)}.`)
    } catch (err) {
      const { message, fields } = extractError(err)
      setActionError(message)
      if (fields) setRenewErrors(fields)
    } finally {
      setBusy(false)
    }
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-5xl">
        <PageHeader title="Certificado" />
        <Alert>{loadError}</Alert>
        <Button to="/certificados">Voltar para a lista</Button>
      </div>
    )
  }

  if (!certificate) return <p className="text-muted">Carregando certificado…</p>

  const isRenewing = certificate.status === 'RENEWING'
  const late = daysUntil(certificate.validUntil) < 0
  // Sem um nome próprio de contato, o cadastro repete o nome da empresa.
  const contactName =
    certificate.contactName &&
    !certificate.companyName.startsWith(certificate.contactName)
      ? certificate.contactName
      : null

  return (
    <div className="mx-auto max-w-5xl">
      <Link
        to="/certificados"
        className="mb-4 inline-block text-accent underline underline-offset-4 hover:text-accent-soft"
      >
        Voltar para certificados
      </Link>

      <PageHeader title={certificate.companyName} description={formatCnpj(certificate.cnpj)}>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setShowMessage(true)}>Avisar cliente</Button>
          <Button to={`/certificados/${id}/editar`}>Editar</Button>
        </div>
      </PageHeader>

      <section aria-label="Validade" className="mb-8">
        <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-2">
          <StatusBadge status={certificate.status} />
          <p>
            Vencimento em {formatDate(certificate.validUntil)}{' '}
            <span className={late ? 'text-danger' : 'text-muted'}>
              ({deadlineLabel(certificate.validUntil)})
            </span>
          </p>
        </div>
        <SingleSignal certificate={certificate} />
      </section>

      <section className="mb-10 rounded-xl border border-line bg-surface p-5 sm:p-6">
        <h3 className="mb-4 text-xl font-medium">Renovação</h3>

        <ActorNotice users={users} currentUser={currentUser} />
        {actionError && <Alert>{actionError}</Alert>}

        {renewValues ? (
          <form onSubmit={handleRenew} noValidate>
            <div className="grid gap-5 md:grid-cols-3">
              <Field label="Novo início" htmlFor="renewFrom" error={renewErrors.validFrom}>
                <input
                  type="date"
                  value={renewValues.validFrom}
                  onChange={(e) => setRenewField('validFrom', e.target.value)}
                />
              </Field>
              <Field label="Novo vencimento" htmlFor="renewUntil" error={renewErrors.validUntil}>
                <input
                  type="date"
                  value={renewValues.validUntil}
                  onChange={(e) => setRenewField('validUntil', e.target.value)}
                />
              </Field>
              <Field
                label="Valor em reais (opcional)"
                htmlFor="renewValue"
                error={renewErrors.renewalValue}
              >
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  value={renewValues.renewalValue}
                  onChange={(e) => setRenewField('renewalValue', e.target.value)}
                />
              </Field>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <Button onClick={closeRenewal} disabled={busy}>Cancelar</Button>
              <Button type="submit" variant="primary" disabled={busy || !currentUser}>
                {busy ? 'Salvando…' : 'Salvar renovação'}
              </Button>
            </div>
          </form>
        ) : (
          <>
            <p className="max-w-[70ch] text-muted">
              {isRenewing
                ? 'A renovação está em andamento. Quando o novo certificado sair, registre as datas.'
                : 'Marque como em renovação enquanto espera o cliente. Quando o novo certificado sair, registre as datas.'}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button
                variant="primary"
                onClick={() => setRenewValues(initialRenewValues(certificate))}
                disabled={busy || !currentUser}
              >
                Registrar renovação
              </Button>
              <Button
                onClick={() => changeStatus(isRenewing ? 'ACTIVE' : 'RENEWING')}
                disabled={busy || !currentUser}
              >
                {isRenewing ? 'Cancelar renovação' : 'Marcar como em renovação'}
              </Button>
            </div>
          </>
        )}
      </section>

      <div className="grid gap-x-10 gap-y-8 md:grid-cols-2">
        <Group title="Empresa">
          <Item label="Razão social">{certificate.companyName}</Item>
          <Item label="Nome fantasia">{certificate.tradeName || 'Não informado'}</Item>
          <Item label="WhatsApp">{formatPhone(certificate.contactPhone)}</Item>
          {contactName && <Item label="Falar com">{contactName}</Item>}
        </Group>

        <Group title="Certificado">
          <Item label="Início">{formatDate(certificate.validFrom)}</Item>
          <Item label="Emissor">{certificate.issuer}</Item>
          <Item label="Emitido por nós">
            {certificate.issuedByUs == null
              ? 'Não informado'
              : certificate.issuedByUs ? 'Sim' : 'Não'}
          </Item>
          <Item label="Renovação">{formatCurrency(certificate.renewalValue)}</Item>
        </Group>

        <Group title="Registro">
          <Item label="Cadastrado por">{certificate.createdBy?.name ?? 'Não informado'}</Item>
          <Item label="Cadastrado em">{formatDateTime(certificate.createdAt)}</Item>
          <Item label="Renovado por">{certificate.renewedBy?.name ?? 'Ainda não renovado'}</Item>
          <Item label="Última alteração">{formatDateTime(certificate.updatedAt)}</Item>
        </Group>
      </div>

      {showMessage && (
        <ClientMessageDialog
          certificate={certificate}
          onClose={() => setShowMessage(false)}
        />
      )}
    </div>
  )
}
