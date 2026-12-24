import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { certificateService } from '../services/certificateService'
import { userService } from '../services/userService'
import { extractError } from '../utils/errors'
import { readSavedUser, saveUser } from '../utils/currentUser'

const buttonClass =
  'rounded-lg border border-line px-4 py-2.5 text-sm font-semibold text-fg transition-colors hover:bg-elevated disabled:cursor-not-allowed disabled:opacity-50'
const inputClass =
  'w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-sm text-fg focus:border-accent focus:outline-none'

export default function CertificateImport() {
  const [users, setUsers] = useState([])
  const [createdByUserId, setCreatedByUserId] = useState('')
  const [file, setFile] = useState(null)
  const [loadingUsers, setLoadingUsers] = useState(true)
  const [busy, setBusy] = useState(false)
  const [pageError, setPageError] = useState(null)
  const [result, setResult] = useState(null)

  useEffect(() => {
    let ignore = false
    userService
      .list()
      .then((data) => {
        if (ignore) return
        setUsers(data)
        const preferred =
          data.find((user) => String(user.id) === readSavedUser()) ?? data[0]
        if (preferred) setCreatedByUserId(String(preferred.id))
      })
      .catch((err) => {
        if (!ignore) setPageError(extractError(err).message)
      })
      .finally(() => {
        if (!ignore) setLoadingUsers(false)
      })

    return () => {
      ignore = true
    }
  }, [])

  async function downloadTemplate() {
    setPageError(null)
    try {
      const blob = await certificateService.downloadImportTemplate()
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = 'certificados-importacao.xlsx'
      anchor.click()
      URL.revokeObjectURL(url)
    } catch {
      setPageError('Não foi possível baixar a planilha vazia.')
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!file || !createdByUserId) return

    setBusy(true)
    setPageError(null)
    setResult(null)
    try {
      const response = await certificateService.importSpreadsheet(
        file,
        createdByUserId,
      )
      saveUser(createdByUserId)
      setResult(response)
    } catch (err) {
      setPageError(extractError(err).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-8">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-accent">
          Certificados
        </p>
        <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Importação por planilha
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          Baixe o modelo, preencha os certificados e envie o arquivo Excel para
          validação e importação.
        </p>
      </div>

      <div className="rounded-xl border border-line bg-surface p-5 sm:p-6">
        <div className="mb-5">
          <button type="button" onClick={downloadTemplate} className={buttonClass}>
            Obter planilha vazia
          </button>
        </div>

        {loadingUsers ? (
          <p className="text-sm text-muted">Carregando usuários…</p>
        ) : users.length === 0 ? (
          <div className="rounded-lg border border-line bg-elevated/50 p-4 text-sm">
            <p>Cadastre um usuário antes de importar certificados.</p>
            <Link to="/usuarios" className="mt-2 inline-block text-accent hover:underline">
              Ir para Usuários
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="createdByUserId" className="mb-1.5 block text-sm font-medium">
                Importado por
              </label>
              <select
                id="createdByUserId"
                value={createdByUserId}
                onChange={(event) => setCreatedByUserId(event.target.value)}
                className={inputClass}
              >
                {users.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="spreadsheet" className="mb-1.5 block text-sm font-medium">
                Planilha Excel (.xlsx)
              </label>
              <input
                id="spreadsheet"
                type="file"
                accept=".xlsx"
                onChange={(event) => {
                  setFile(event.target.files?.[0] ?? null)
                  setResult(null)
                }}
                className={inputClass}
              />
            </div>

            <button type="submit" disabled={busy || !file} className={buttonClass}>
              {busy ? 'Validando e importando…' : 'Importar certificados'}
            </button>
          </form>
        )}
      </div>

      {pageError && (
        <div className="mt-4 rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-danger">
          {pageError}
        </div>
      )}

      {result && (
        <div className="mt-4 rounded-lg border border-line bg-surface p-4 text-sm">
          <p className="font-semibold">
            {result.importedCount} certificado{result.importedCount === 1 ? '' : 's'} importado
            {result.importedCount === 1 ? '' : 's'}.
          </p>
          {result.ignoredRows.length > 0 && (
            <div className="mt-3 rounded-md border border-warn/30 bg-warn/10 p-3">
              <p>
                Importação não funciona com certificados com prazo de validade de mais de 1 ano.
                As linhas {result.ignoredRows.join(', ')} foram ignoradas.
              </p>
            </div>
          )}
          {result.errors.length > 0 && (
            <div className="mt-3">
              <p className="font-medium text-danger">
                Nenhum certificado foi gravado porque há dados que precisam de correção:
              </p>
              <ul className="mt-2 list-inside list-disc space-y-1 text-danger">
                {result.errors.map((error, index) => (
                  <li key={`${error.row}-${index}`}>
                    {error.row > 0 ? `Linha ${error.row}: ` : ''}{error.message}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {result.importedCount > 0 && (
            <Link to="/certificados" className="mt-3 inline-block text-accent hover:underline">
              Ver certificados
            </Link>
          )}
        </div>
      )}

      <section className="mt-8 border-t border-line pt-6">
        <h3 className="text-sm font-semibold">Instruções para preenchimento</h3>
        <ol className="mt-3 list-inside list-decimal space-y-2 text-sm leading-6 text-muted">
          <li>Não altere a linha dos cabeçalhos nem os nomes das colunas.</li>
          <li>
            Preencha CNPJ, Razão Social, Telefone, Vencimento e Contato. Nome
            Fantasia pode ficar vazio.
          </li>
          <li>
            Informe o vencimento no formato DD/MM/AAAA. CNPJ e telefone podem
            incluir pontuação, como pontos, barras, parênteses e hífen.
          </li>
          <li>
            O início da validade será calculado como um ano antes do vencimento.
            Se incluir uma coluna adicional “INÍCIO DA VALIDADE”, linhas com
            prazo superior a um ano serão ignoradas.
          </li>
          <li>
            O Emissor será preenchido como “Desconhecido” e “Emitido por nós”
            ficará como “Não informado”.
          </li>
          <li>
            CNPJs já cadastrados ou repetidos na planilha, e outros dados
            inválidos, serão apontados por linha. Corrija os erros para importar
            os registros válidos.
          </li>
        </ol>
      </section>
    </div>
  )
}
