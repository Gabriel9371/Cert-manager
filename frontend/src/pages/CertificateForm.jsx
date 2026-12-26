import { useEffect, useState } from 'react'
import { useNavigate, useOutletContext, useParams } from 'react-router-dom'
import ActorNotice from '../components/ActorNotice'
import Alert from '../components/Alert'
import Button from '../components/Button'
import Field from '../components/Field'
import PageHeader from '../components/PageHeader'
import { certificateService } from '../services/certificateService'
import { isValidCnpj, maskCnpj, normalizeCnpj } from '../utils/cnpj'
import { extractError } from '../utils/errors'
import { maskPhone } from '../utils/format'

const EMPTY = {
  companyName: '',
  tradeName: '',
  cnpj: '',
  issuer: '',
  issuedByUs: false,
  validFrom: '',
  validUntil: '',
  contactPhone: '',
  renewalValue: '',
}

// Resposta do backend -> valores do formulário (tudo como string).
function toFormValues(certificate) {
  return {
    companyName: certificate.companyName ?? '',
    tradeName: certificate.tradeName ?? '',
    cnpj: maskCnpj(certificate.cnpj),
    issuer: certificate.issuer ?? '',
    issuedByUs: certificate.issuedByUs ?? null,
    validFrom: certificate.validFrom ?? '',
    validUntil: certificate.validUntil ?? '',
    contactPhone: maskPhone(certificate.contactPhone),
    renewalValue: String(certificate.renewalValue ?? ''),
  }
}

// Valores do formulário -> corpo da requisição.
function toPayload(values) {
  return {
    companyName: values.companyName.trim(),
    tradeName: values.tradeName.trim(),
    cnpj: normalizeCnpj(values.cnpj),
    issuer: values.issuer.trim(),
    issuedByUs: values.issuedByUs,
    validFrom: values.validFrom,
    validUntil: values.validUntil,
    contactPhone: values.contactPhone.replace(/\D/g, ''),
    renewalValue: values.renewalValue === '' ? null : Number(values.renewalValue),
  }
}

function validate(values, hadRenewalValue) {
  const errors = {}

  if (!values.companyName.trim()) errors.companyName = 'Informe a razão social.'

  if (!values.cnpj.trim()) errors.cnpj = 'Informe o CNPJ.'
  else if (!isValidCnpj(values.cnpj))
    errors.cnpj = 'Esse CNPJ não existe. Confira os números.'

  const phoneDigits = values.contactPhone.replace(/\D/g, '')
  if (phoneDigits.length < 10) errors.contactPhone = 'Informe o número com DDD.'

  if (!values.validFrom) errors.validFrom = 'Informe a data de início.'
  if (!values.validUntil) errors.validUntil = 'Informe a data de vencimento.'
  else if (values.validFrom && values.validUntil <= values.validFrom)
    errors.validUntil = 'O vencimento deve ser depois do início.'

  if (!values.issuer.trim()) errors.issuer = 'Informe quem emitiu o certificado.'

  if (values.renewalValue !== '' && !(Number(values.renewalValue) >= 0))
    errors.renewalValue = 'Informe um valor de zero para cima.'
  // O backend ignora valor vazio na edição; melhor avisar do que fingir que salvou.
  else if (values.renewalValue === '' && hadRenewalValue)
    errors.renewalValue = 'Ainda não é possível deixar vazio. Use 0.'

  return errors
}

function Group({ title, children }) {
  return (
    <fieldset className="border-t border-line pt-5">
      <legend className="float-left mb-4 w-full text-xl font-medium">{title}</legend>
      <div className="clear-both grid gap-5 md:grid-cols-2">{children}</div>
    </fieldset>
  )
}

export default function CertificateForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const { users, currentUser, notify } = useOutletContext()

  const [values, setValues] = useState(EMPTY)
  const [hadRenewalValue, setHadRenewalValue] = useState(false)
  const [loading, setLoading] = useState(isEdit)
  const [loadError, setLoadError] = useState(null)
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!isEdit) return
    let ignore = false

    certificateService
      .getById(id)
      .then((data) => {
        if (ignore) return
        setValues(toFormValues(data))
        setHadRenewalValue(data.renewalValue != null)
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
      .finally(() => {
        if (!ignore) setLoading(false)
      })

    return () => {
      ignore = true
    }
  }, [id, isEdit])

  function setField(name, value) {
    setValues((prev) => ({ ...prev, [name]: value }))
    // Ao editar um campo, some o erro dele.
    setErrors((prev) => ({ ...prev, [name]: undefined }))
  }

  async function handleSubmit(event) {
    event.preventDefault()

    const found = validate(values, hadRenewalValue)
    setErrors(found)
    const firstError = Object.keys(found)[0]
    if (firstError) {
      document.getElementById(firstError)?.focus()
      return
    }

    setSaving(true)
    setSubmitError(null)

    try {
      const payload = toPayload(values)
      const saved = isEdit
        ? await certificateService.update(id, { ...payload, issuedByUsProvided: true })
        : await certificateService.create({
            ...payload,
            // O backend ainda exige um nome de contato (até 90 letras). Como o
            // formulário só pede o WhatsApp, vai o nome da empresa.
            contactName: payload.companyName.slice(0, 90),
            createdByUserId: currentUser.id,
          })

      notify(isEdit ? 'Alterações salvas.' : 'Certificado cadastrado.')
      navigate(`/certificados/${saved.id}`)
    } catch (err) {
      const { message, fields, status } = extractError(err)
      setSubmitError(
        status >= 500
          ? 'Não foi possível salvar. Confira se esse CNPJ já está cadastrado.'
          : message,
      )
      if (fields) setErrors(fields)
      setSaving(false)
      window.scrollTo({ top: 0 })
    }
  }

  const title = isEdit ? 'Editar certificado' : 'Novo certificado'

  if (loading) return <p className="text-muted">Carregando certificado…</p>

  if (loadError) {
    return (
      <div className="mx-auto max-w-4xl">
        <PageHeader title={title} />
        <Alert>{loadError}</Alert>
        <Button to="/certificados">Voltar para a lista</Button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mx-auto max-w-4xl">
      <PageHeader title={title} />

      {!isEdit && <ActorNotice users={users} currentUser={currentUser} />}
      {submitError && <Alert>{submitError}</Alert>}

      <div className="space-y-9">
        <Group title="Empresa">
          <Field label="Razão social" htmlFor="companyName" error={errors.companyName}>
            <input
              type="text"
              maxLength={100}
              value={values.companyName}
              onChange={(e) => setField('companyName', e.target.value)}
            />
          </Field>
          <Field label="Nome fantasia (opcional)" htmlFor="tradeName" error={errors.tradeName}>
            <input
              type="text"
              maxLength={100}
              value={values.tradeName}
              onChange={(e) => setField('tradeName', e.target.value)}
            />
          </Field>
          <Field label="CNPJ" htmlFor="cnpj" error={errors.cnpj}>
            <input
              type="text"
              value={values.cnpj}
              onChange={(e) => setField('cnpj', maskCnpj(e.target.value))}
              placeholder="00.000.000/0000-00"
              autoComplete="off"
            />
          </Field>
          <Field
            label="Contato (WhatsApp)"
            htmlFor="contactPhone"
            error={errors.contactPhone}
            hint="Usado para avisar o cliente sobre o vencimento."
          >
            <input
              type="tel"
              value={values.contactPhone}
              onChange={(e) => setField('contactPhone', maskPhone(e.target.value))}
              placeholder="(61) 99999-9999"
              autoComplete="off"
            />
          </Field>
        </Group>

        <Group title="Validade">
          <Field label="Início" htmlFor="validFrom" error={errors.validFrom}>
            <input
              type="date"
              value={values.validFrom}
              onChange={(e) => setField('validFrom', e.target.value)}
            />
          </Field>
          <Field
            label="Vencimento"
            htmlFor="validUntil"
            error={errors.validUntil}
            hint="O status muda sozinho conforme essa data."
          >
            <input
              type="date"
              value={values.validUntil}
              onChange={(e) => setField('validUntil', e.target.value)}
            />
          </Field>
        </Group>

        <Group title="Emissão">
          <Field
            label="Emissor"
            htmlFor="issuer"
            error={errors.issuer}
            hint="Autoridade ou empresa que emitiu o certificado."
          >
            <input
              type="text"
              maxLength={50}
              value={values.issuer}
              onChange={(e) => setField('issuer', e.target.value)}
            />
          </Field>
          <Field label="Emitido por nós" htmlFor="issuedByUs">
            <select
              value={values.issuedByUs === null ? '' : String(values.issuedByUs)}
              onChange={(e) =>
                setField('issuedByUs', e.target.value === '' ? null : e.target.value === 'true')
              }
            >
              <option value="">Não informado</option>
              <option value="true">Sim</option>
              <option value="false">Não</option>
            </select>
          </Field>
          <Field
            label="Valor da renovação em reais (opcional)"
            htmlFor="renewalValue"
            error={errors.renewalValue}
            hint="Aparece na mensagem para o cliente. Vazio, usa R$ 180,00."
          >
            <input
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={values.renewalValue}
              onChange={(e) => setField('renewalValue', e.target.value)}
            />
          </Field>
        </Group>
      </div>

      <div className="mt-9 flex justify-end gap-2 border-t border-line pt-5">
        <Button to={isEdit ? `/certificados/${id}` : '/certificados'}>Cancelar</Button>
        <Button
          type="submit"
          variant="primary"
          disabled={saving || (!isEdit && !currentUser)}
        >
          {saving ? 'Salvando…' : isEdit ? 'Salvar alterações' : 'Cadastrar certificado'}
        </Button>
      </div>
    </form>
  )
}
