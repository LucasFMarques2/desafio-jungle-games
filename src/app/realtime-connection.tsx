import { useRealtimeSync } from '@/features/realtime/hooks/use-realtime-sync'

/** Abre a conexão de tempo real enquanto o app está montado e liga os eventos ao cache. */
export function RealtimeConnection() {
  useRealtimeSync()
  return null
}
