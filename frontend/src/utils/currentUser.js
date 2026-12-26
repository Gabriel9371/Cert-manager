import { useSyncExternalStore } from 'react'

// Como não há login(ainda), guardamos o último usuário escolhido nas ações
// (conveniência: se o storage falhar, o app segue funcionando sem isso).
const STORAGE_KEY = 'certmanager:userId'
const CHANGE_EVENT = 'certmanager:user-changed'

export function readSavedUser() {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

export function saveUser(id) {
  try {
    localStorage.setItem(STORAGE_KEY, String(id))
  } catch {
    // no problem ;) : só perde a conveniência
  }
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

function subscribe(callback) {
  window.addEventListener(CHANGE_EVENT, callback)
  window.addEventListener('storage', callback) // mudou em outra aba
  return () => {
    window.removeEventListener(CHANGE_EVENT, callback)
    window.removeEventListener('storage', callback)
  }
}

// Id do usuário atual, sempre em dia com o que foi escolhido na barra inferior.
export function useSavedUser() {
  return useSyncExternalStore(subscribe, readSavedUser)
}
