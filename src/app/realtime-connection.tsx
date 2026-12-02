import { useEffect } from 'react'
import { getSocket } from '@/shared/lib/realtime/socket'

/**
 * Abre a conexão de tempo real enquanto o app está montado.
 * Assinaturas por usuário e reconciliação com a API entram na etapa 9.
 */
export function RealtimeConnection() {
  useEffect(() => {
    const socket = getSocket()
    socket.connect()
    return () => {
      socket.disconnect()
    }
  }, [])

  return null
}
