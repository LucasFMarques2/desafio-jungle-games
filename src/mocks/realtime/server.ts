import { toSocketIo } from '@mswjs/socket.io-binding'
import { ws, type WebSocketHandlerConnection } from 'msw'
import { REALTIME_EVENTS, sessionMessageSchema } from '@/shared/api/contracts/realtime'
import { SOCKET_PATH, SOCKET_URL } from '@/shared/lib/realtime/config'
import { getDb } from '../db/store'

const link = ws.link(`${SOCKET_URL.replace(/^http/, 'ws')}${SOCKET_PATH}/*`)

const PING_INTERVAL_MS = 20_000

interface ConnectedClient {
  connection: WebSocketHandlerConnection
  io: ReturnType<typeof toSocketIo>
  userId: string | null
}

const clients = new Set<ConnectedClient>()

function userForToken(token: string | null) {
  if (!token) return null
  const session = getDb().sessions.find((item) => item.token === token)
  return session && session.expiresAt > Date.now() ? session.userId : null
}

export const realtimeHandlers = [
  link.addEventListener('connection', (connection) => {
    const client: ConnectedClient = { connection, io: toSocketIo(connection), userId: null }
    clients.add(client)

    client.io.client.on(REALTIME_EVENTS.session, (_event, payload: unknown) => {
      const parsed = sessionMessageSchema.safeParse(payload)
      client.userId = parsed.success ? userForToken(parsed.data.token) : null
    })

    const ping = window.setInterval(() => connection.client.send('2'), PING_INTERVAL_MS)

    connection.client.addEventListener('close', () => {
      window.clearInterval(ping)
      clients.delete(client)
    })
  }),
]

export const realtimeServer = {
  emit(event: string, payload: unknown) {
    clients.forEach(({ io }) => io.client.emit(event, payload))
  },
  emitToUser(userId: string, event: string, payload: unknown) {
    clients.forEach((client) => {
      if (client.userId === userId) client.io.client.emit(event, payload)
    })
  },
  disconnectAll() {
    clients.forEach(({ connection }) => connection.client.close())
  },
  get connectedClients() {
    return clients.size
  },
  clientsForUser(userId: string | null) {
    return [...clients].filter((client) => client.userId === userId).length
  },
}
