import { saveUser } from '../utils/currentUser'
import Button from './Button'

// Só aparece quando ainda não dá para saber quem está usando o sistema.
// Depois da primeira escolha, vale para todas as telas.
export default function ActorNotice({ users, currentUser }) {
  if (currentUser || users === null) return null

  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-warn bg-warn/10 px-4 py-3">
      {users.length === 0 ? (
        <>
          <p>Cadastre uma pessoa antes de continuar. O nome dela fica no registro.</p>
          <Button to="/usuarios">Ir para Usuários</Button>
        </>
      ) : (
        <>
          <label htmlFor="actor-choice">
            Quem é você? Seu nome fica no registro do que for feito aqui.
          </label>
          <select
            id="actor-choice"
            value=""
            onChange={(event) => saveUser(event.target.value)}
            className="min-h-10 rounded-lg border border-line bg-surface px-3"
          >
            <option value="" disabled>Escolha seu nome</option>
            {users.map((user) => (
              <option key={user.id} value={user.id}>{user.name}</option>
            ))}
          </select>
        </>
      )}
    </div>
  )
}
