const MAX_SEEN = 500

export function createSeenEvents(max = MAX_SEEN) {
  const seen = new Set<string>()
  return {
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
