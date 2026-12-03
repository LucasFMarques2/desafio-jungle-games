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

function write(key: string, value: string | null): boolean {
  try {
    if (value === null) window.localStorage.removeItem(key)
    else window.localStorage.setItem(key, value)
    return true
  } catch {
    return false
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

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== TOKEN_KEY) return
    memoryToken = event.newValue
    emitSessionEvent({ type: 'changed' })
  })
}
