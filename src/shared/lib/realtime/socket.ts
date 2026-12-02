import { io, type Socket } from 'socket.io-client'
import { SOCKET_PATH, SOCKET_URL } from './config'

let socket: Socket | null = null

/**
 * Cliente Socket.IO único da aplicação. Só usa o transporte WebSocket:
 * é o que o MSW consegue interceptar (o long-polling HTTP não é simulado).
 */
export function getSocket(): Socket {
  socket ??= io(SOCKET_URL, {
    path: SOCKET_PATH,
    transports: ['websocket'],
    autoConnect: false,
    reconnectionDelay: 500,
    reconnectionDelayMax: 3_000,
  })
  return socket
}
