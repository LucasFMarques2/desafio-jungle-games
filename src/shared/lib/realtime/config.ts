import { env } from '@/shared/config/env'

/**
 * Caminho do Socket.IO. Não usamos o padrão "/socket.io/" porque o MSW remove esse prefixo
 * ao comparar endereços, e o que sobra ("/") colide com o WebSocket do hot reload do Vite.
 *
 * Este arquivo não importa o socket.io-client de propósito: o mock importa daqui,
 * e o socket.io-client só pode carregar depois que o MSW sobe (ver main.tsx).
 */
export const SOCKET_PATH = '/realtime'

export const SOCKET_URL = env.socketUrl
