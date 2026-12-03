import { toSocketIo } from '@mswjs/socket.io-binding'
import { ws, type WebSocketHandlerConnection } from 'msw'
import { REALTIME_EVENTS, sessionMessageSchema } from '@/shared/api/contracts/realtime'
import { SOCKET_PATH, SOCKET_URL } from '@/shared/lib/realtime/config'
import { getDb } from '../db/store'

/**
 * Servidor Socket.IO simulado pelo MSW (só transporte WebSocket).
 * Os handlers REST publicam eventos por aqui quando os dados simulados mudam.
 * Cada conexão informa a sessão ("session"): eventos privados vão só para o dono.
 */
const link = ws.link(`${SOCKET_URL.replace(/^http/, 'ws')}${SOCKET_PATH}/*`)

// O cliente derruba a conexão se não receber "ping" (pingInterval 25 s + pingTimeout 5 s)
const PING_INTERVAL_MS = 20_000

interface ConnectedClient {
  connection: WebSocketHandlerConnection
  io: ReturnType<typeof toSocketIo>
  /** Conta ligada a esta conexão (null = visitante) */
  userId: string | null
}

const clients = new Set<ConnectedClient>()

/** Token → usuário, com as mesmas regras da API (sessão inexistente ou vencida = visitante). */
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
  /** Envia um evento para todos os clientes conectados (eventos públicos). */
  emit(event: string, payload: unknown) {
    clients.forEach(({ io }) => io.client.emit(event, payload))
  },
  /** Envia só para as conexões ligadas a esta conta (eventos privados). */
  emitToUser(userId: string, event: string, payload: unknown) {
    clients.forEach((client) => {
      if (client.userId === userId) client.io.client.emit(event, payload)
    })
  },
  /** Simula queda do servidor: o cliente tenta reconectar sozinho. */
  disconnectAll() {
    clients.forEach(({ connection }) => connection.client.close())
  },
  get connectedClients() {
    return clients.size
  },
  /** Quantas conexões estão ligadas a uma conta (testes de isolamento) */
  clientsForUser(userId: string | null) {
    return [...clients].filter((client) => client.userId === userId).length
  },
}
