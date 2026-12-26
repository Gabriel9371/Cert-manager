import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import ActorNotice from '../components/ActorNotice'
import Alert from '../components/Alert'
import Button from '../components/Button'
import PageHeader from '../components/PageHeader'
import { certificateService } from '../services/certificateService'
import { extractError } from '../utils/errors'

function Step({ number, title, children }) {
  return (
    <li className="flex gap-4 py-6">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-elevated text-lg font-bold text-accent">
        {number}
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="mb-3 mt-1 text-xl font-medium">{title}</h3>
        {children}
      </div>
    </li>
  )
}

function Result({ result }) {
  const { importedCount, ignoredRows, errors } = result
  // Linha 0 = problema no arquivo inteiro, não em uma linha específica.
  const fileErrors = errors.filter((error) => error.row === 0)
  const rowErrors = errors.filter((error) => error.row > 0)

  return (
    <section aria-label="Resultado da importação" className="mt-8">
      {errors.length === 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-ok bg-ok/10 px-4 py-3">
          <p>
            {importedCount === 1
              ? '1 certificado importado.'
              : `${importedCount} certificados importados.`}
          </p>
          {importedCount > 0 && <Button to="/certificados">Ver certificados</Button>}
        </div>
      )}

      {fileErrors.map((error) => (
        <Alert key={error.message}>{error.message}</Alert>
      ))}

      {rowErrors.length > 0 && (
        <>
          <h3 className="text-xl font-medium">Nada foi importado ainda</h3>
          <p className="mt-1 text-muted">
            Corrija estas linhas na planilha e envie de novo.
          </p>
          <table className="mt-4 w-full text-left">
            <thead className="border-b-2 border-line text-sm text-muted">
              <tr>
                <th className="w-20 py-2 pr-4 font-medium">Linha</th>
                <th className="py-2 font-medium">O que corrigir</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rowErrors.map((error, index) => (
                <tr key={`${error.row}-${index}`} className="align-top">
                  <td className="py-2.5 pr-4 font-medium tabular-nums">{error.row}</td>
                  <td className="py-2.5">{error.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      {ignoredRows.length > 0 && (
        <p className="mt-4 rounded-lg border border-warn bg-warn/10 px-4 py-3">
          Linhas ignoradas por terem validade maior que 1 ano: {ignoredRows.join(', ')}.
        </p>
      )}
    </section>
  )
}

export default function CertificateImport() {
  const { users, currentUser } = useOutletContext()
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false)
  const [pageError, setPageError] = useState(null)
  const [result, setResult] = useState(null)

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
      setPageError('Não foi possível baixar o modelo. Verifique se o servidor está ligado.')
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!file || !currentUser) return

    setBusy(true)
    setPageError(null)
    setResult(null)
    try {
      setResult(await certificateService.importSpreadsheet(file, currentUser.id))
    } catch (err) {
      setPageError(extractError(err).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Importar planilha"
        description="Cadastre vários certificados de uma vez com um arquivo do Excel."
      />

      <ActorNotice users={users} currentUser={currentUser} />
      {pageError && <Alert>{pageError}</Alert>}

      <ol className="divide-y divide-line border-y border-line">
        <Step number="1" title="Baixe o modelo">
          <Button onClick={downloadTemplate}>Baixar modelo</Button>
        </Step>

        <Step number="2" title="Preencha uma linha por certificado">
          <ul className="max-w-[70ch] list-disc space-y-1.5 pl-5 text-muted marker:text-accent">
            <li>Não mude os nomes das colunas.</li>
            <li>Em Telefone, coloque o WhatsApp com DDD. Em Contato, o nome da pessoa.</li>
            <li>Escreva o vencimento como DD/MM/AAAA.</li>
            <li>Só o Nome Fantasia pode ficar vazio.</li>
            <li>O início da validade é calculado como um ano antes do vencimento.</li>
            <li>O emissor entra como “Desconhecido”. Você pode editar depois.</li>
          </ul>
        </Step>

        <Step number="3" title="Envie o arquivo">
          <form onSubmit={handleSubmit} className="flex flex-col items-start gap-4">
            <input
              type="file"
              accept=".xlsx"
              aria-label="Planilha Excel (.xlsx)"
              onChange={(event) => {
                setFile(event.target.files?.[0] ?? null)
                setResult(null)
              }}
              className="w-full max-w-xl cursor-pointer rounded-lg border border-line bg-surface p-2 text-muted file:mr-4 file:cursor-pointer file:rounded-md file:border-0 file:bg-elevated file:px-3 file:py-2 file:text-fg hover:border-accent"
            />
            <Button
              type="submit"
              variant="primary"
              disabled={busy || !file || !currentUser}
            >
              {busy ? 'Importando…' : 'Importar certificados'}
            </Button>
          </form>
        </Step>
      </ol>

      {result && <Result result={result} />}
    </div>
  )
}
