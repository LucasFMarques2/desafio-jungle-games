/**
 * Ids dos eventos já aplicados (o Socket.IO pode entregar o mesmo evento mais de uma vez,
 * por exemplo depois de reconectar). Guarda só os últimos para não crescer sem limite.
 */
const MAX_SEEN = 500

export function createSeenEvents(max = MAX_SEEN) {
  const seen = new Set<string>()
  return {
    /** true na primeira vez que o id aparece; false se for repetido */
    first(eventId: string) {
      if (seen.has(eventId)) return false
      seen.add(eventId)
      if (seen.size > max) {
        const oldest = seen.values().next().value
        if (oldest !== undefined) seen.delete(oldest)
      }
      return true
    },
    clear() {
      seen.clear()
    },
  }
}
