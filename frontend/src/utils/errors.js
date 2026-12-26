// Converte um erro do axios em { message, fields, status }.
export function extractError(err) {
  if (!err.response) {
    return {
      message: 'Não foi possível conectar ao servidor. Verifique se ele está ligado.',
      fields: null,
      status: null,
    }
  }

  const { status } = err.response
  const data = err.response.data ?? {}

  // Nos erros 5xx o servidor só manda "Internal Server Error", que não ajuda ninguém.
  const message =
    status < 500 && typeof data.error === 'string'
      ? data.error
      : 'O servidor não conseguiu concluir a operação.'

  return { message, fields: data.fields ?? null, status }
}
