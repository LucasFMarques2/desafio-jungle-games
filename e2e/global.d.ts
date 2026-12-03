// Tipos mínimos da API de controle dos mocks exposta pelo app (src/mocks/browser.ts)
interface Window {
  __KURIO_MOCKS__?: {
    resetDb: () => void
    expireSessions: () => void
    setConfig: (patch: Record<string, unknown>) => void
    realtime: {
      connectedClients: number
      disconnectAll: () => void
      emit: (event: string, payload: unknown) => void
    }
  }
}
