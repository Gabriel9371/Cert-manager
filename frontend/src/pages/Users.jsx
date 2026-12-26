import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import Alert from '../components/Alert'
import Button from '../components/Button'
import ConfirmDialog from '../components/ConfirmDialog'
import Dialog from '../components/Dialog'
import Field from '../components/Field'
import PageHeader from '../components/PageHeader'
import { userService } from '../services/userService'
import { extractError } from '../utils/errors'
import { USER_ROLES } from '../utils/status'

const EMPTY = { name: '', email: '', password: '', role: 'USER' }

// user null = cadastro novo.
function UserDialog({ user, onSaved, onClose }) {
  const [values, setValues] = useState(
    user ? { name: user.name, email: user.email ?? '', password: '', role: user.role } : EMPTY,
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const setField = (name) => (event) =>
    setValues((prev) => ({ ...prev, [name]: event.target.value }))

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setError(null)

    try {
      // Senha vazia na edição significa "manter a atual".
      const payload = { ...values, password: values.password || undefined }
      const saved = user
        ? await userService.update(user.id, payload)
        : await userService.create(payload)
      onSaved(saved)
    } catch (err) {
      const { message, status } = extractError(err)
      setError(
        status >= 500
          ? 'Não foi possível salvar. Confira se esse e-mail já está em uso.'
          : message,
      )
      setSaving(false)
    }
  }

  return (
    <Dialog title={user ? 'Editar usuário' : 'Novo usuário'} busy={saving} onClose={onClose}>
      <form onSubmit={handleSubmit} className="mt-5">
        {error && <Alert>{error}</Alert>}
        <div className="space-y-4">
          <Field label="Nome" htmlFor="userName">
            <input
              required
              maxLength={100}
              data-autofocus
              value={values.name}
              onChange={setField('name')}
            />
          </Field>
          <Field label="E-mail" htmlFor="userEmail">
            <input
              required
              type="email"
              maxLength={100}
              value={values.email}
              onChange={setField('email')}
            />
          </Field>
          <Field
            label={user ? 'Nova senha (opcional)' : 'Senha'}
            htmlFor="userPassword"
            hint={user ? 'Deixe vazio para manter a atual.' : undefined}
          >
            <input
              required={!user}
              type="password"
              autoComplete="new-password"
              value={values.password}
              onChange={setField('password')}
            />
          </Field>
          <Field label="Perfil" htmlFor="userRole">
            <select value={values.role} onChange={setField('role')}>
              {Object.entries(USER_ROLES).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </Field>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Button onClick={onClose} disabled={saving}>Cancelar</Button>
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? 'Salvando…' : 'Salvar usuário'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}

export default function Users() {
  const { reloadUsers, notify } = useOutletContext()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  // undefined = fechado, null = novo, objeto = editando.
  const [editing, setEditing] = useState(undefined)
  const [toDelete, setToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [actionError, setActionError] = useState(null)

  useEffect(() => {
    let ignore = false
    userService
      .list()
      .then((data) => {
        if (!ignore) setUsers(data)
      })
      .catch((err) => {
        if (!ignore) setLoadError(extractError(err).message)
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })
    return () => {
      ignore = true
    }
  }, [reloadKey])

  function retry() {
    setLoadError(null)
    setLoading(true)
    setReloadKey((key) => key + 1)
  }

  function handleSaved(saved) {
    setUsers((prev) =>
      editing ? prev.map((user) => (user.id === saved.id ? saved : user)) : [...prev, saved],
    )
    setEditing(undefined)
    reloadUsers()
    notify('Usuário salvo.')
  }

  async function handleDelete() {
    setDeleting(true)
    setActionError(null)
    try {
      await userService.remove(toDelete.id)
      setUsers((prev) => prev.filter((user) => user.id !== toDelete.id))
      reloadUsers()
      notify('Usuário excluído.')
    } catch (err) {
      const { message, status } = extractError(err)
      setActionError(
        status >= 500
          ? `Não foi possível excluir ${toDelete.name}. Quem já registrou certificados precisa continuar cadastrado.`
          : message,
      )
    } finally {
      setDeleting(false)
      setToDelete(null)
    }
  }

  let content
  if (loading) content = <p className="text-muted">Carregando usuários…</p>
  else if (loadError) content = <Alert onRetry={retry}>{loadError}</Alert>
  else if (users.length === 0)
    content = (
      <p className="border-t border-line py-8 text-muted">
        Ninguém cadastrado ainda. Comece por você em “Novo usuário”.
      </p>
    )
  else
    content = (
      <table className="w-full text-left">
        <thead className="hidden border-b-2 border-line text-sm text-muted sm:table-header-group">
          <tr>
            <th className="py-2 pl-3 pr-4 font-medium">Nome</th>
            <th className="px-4 py-2 font-medium">Perfil</th>
            <th className="py-2 pl-4 pr-3 text-right font-medium">Ações</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {users.map((user) => (
            <tr key={user.id} className="align-top transition-colors hover:bg-elevated">
              <td className="py-3 pl-3 pr-4">
                <div className="font-medium">{user.name}</div>
                <div className="break-all text-sm text-muted">{user.email}</div>
                <div className="text-sm text-muted sm:hidden">{USER_ROLES[user.role]}</div>
              </td>
              <td className="hidden px-4 py-3 sm:table-cell">
                {USER_ROLES[user.role] ?? user.role}
              </td>
              <td className="whitespace-nowrap py-2 pl-4 pr-1 text-right">
                <button
                  type="button"
                  onClick={() => setEditing(user)}
                  className="rounded-md px-2 py-1.5 text-accent underline decoration-muted underline-offset-4 transition-colors hover:bg-primary hover:text-white"
                >
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => setToDelete(user)}
                  className="rounded-md px-2 py-1.5 text-danger transition-colors hover:bg-danger hover:text-bg"
                >
                  Excluir
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    )

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="Usuários"
        description="Quem cadastra certificados e registra renovações."
      >
        <Button variant="primary" onClick={() => setEditing(null)}>Novo usuário</Button>
      </PageHeader>

      {actionError && <Alert>{actionError}</Alert>}
      {content}

      {editing !== undefined && (
        <UserDialog
          user={editing}
          onSaved={handleSaved}
          onClose={() => setEditing(undefined)}
        />
      )}
      {toDelete && (
        <ConfirmDialog
          title="Excluir usuário"
          message={`Excluir ${toDelete.name}? Essa ação não pode ser desfeita.`}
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
