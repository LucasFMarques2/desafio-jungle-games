import { useRealtimeSync } from '@/features/realtime/hooks/use-realtime-sync'

export function RealtimeConnection() {
  useRealtimeSync()
  return null
}
