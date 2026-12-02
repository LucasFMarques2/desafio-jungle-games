import { toSocketIo } from '@mswjs/socket.io-binding'
import { ws, type WebSocketHandlerConnection } from 'msw'
import { SOCKET_PATH, SOCKET_URL } from '@/shared/lib/realtime/config'

/**
 * Servidor Socket.IO simulado pelo MSW (só transporte WebSocket).
 * Os handlers REST publicam eventos por aqui quando os dados simulados mudam.
 */
const link = ws.link(`${SOCKET_URL.replace(/^http/, 'ws')}${SOCKET_PATH}/*`)

// O cliente derruba a conexão se não receber "ping" (pingInterval 25 s + pingTimeout 5 s)
const PING_INTERVAL_MS = 20_000

interface ConnectedClient {
  connection: WebSocketHandlerConnection
  io: ReturnType<typeof toSocketIo>
}

const clients = new Set<ConnectedClient>()

export const realtimeHandlers = [
  link.addEventListener('connection', (connection) => {
    const client: ConnectedClient = { connection, io: toSocketIo(connection) }
    clients.add(client)

    const ping = window.setInterval(() => connection.client.send('2'), PING_INTERVAL_MS)

    connection.client.addEventListener('close', () => {
      window.clearInterval(ping)
      clients.delete(client)
    })
  }),
]

export const realtimeServer = {
  /** Envia um evento para todos os clientes conectados. */
  emit(event: string, payload: unknown) {
    clients.forEach(({ io }) => io.client.emit(event, payload))
  },
  /** Simula queda do servidor: o cliente tenta reconectar sozinho. */
  disconnectAll() {
    clients.forEach(({ connection }) => connection.client.close())
  },
  get connectedClients() {
    return clients.size
  },
}
