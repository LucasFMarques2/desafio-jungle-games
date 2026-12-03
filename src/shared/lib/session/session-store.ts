/**
 * Credenciais locais da sessão. Política (ARCHITECTURE.md):
 * - o token vai no header Authorization; numa API real seria um cookie HttpOnly,
 *   mas com MSW no navegador não há servidor para guardá-lo;
 * - o id de visitante identifica o carrinho de quem ainda não entrou.
 * O token persiste no localStorage para a sessão sobreviver a refresh.
 */
const TOKEN_KEY = 'kurio:session-token'
const GUEST_ID_KEY = 'kurio:guest-id'

type Listener = (event: SessionEvent) => void
export type SessionEvent = { type: 'expired' } | { type: 'changed' }

const listeners = new Set<Listener>()

function read(key: string) {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key)
    else window.localStorage.setItem(key, value)
  } catch {
    // Sem armazenamento (modo privado): vale só enquanto a página estiver aberta
  }
}

let memoryToken = read(TOKEN_KEY)

export function getSessionToken() {
  return memoryToken
}

export function setSessionToken(token: string | null) {
  memoryToken = token
  write(TOKEN_KEY, token)
}

export function getGuestId() {
  let id = read(GUEST_ID_KEY)
  if (!id) {
    id = crypto.randomUUID()
    write(GUEST_ID_KEY, id)
  }
  return id
}

export function emitSessionEvent(event: SessionEvent) {
  listeners.forEach((listener) => listener(event))
}

export function subscribeSessionEvents(listener: Listener) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

// Outra aba entrou ou saiu: esta aba acompanha (sem misturar dados de usuários diferentes)
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== TOKEN_KEY) return
    memoryToken = event.newValue
    emitSessionEvent({ type: 'changed' })
  })
}
