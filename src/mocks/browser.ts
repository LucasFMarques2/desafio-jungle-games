import { setupWorker } from 'msw/browser'
import { expireAllSessions } from './auth/sessions'
import { getMockConfig, resetMockConfig, setMockConfig, type MockConfig } from './config'
import { updateNftMarket } from './db/market'
import { resetDb } from './db/store'
import { handlers } from './handlers'
import { realtimeServer } from './realtime/server'

export const worker = setupWorker(...handlers)

/** API usada pelo painel de mocks e pelos testes Playwright (window.__KURIO_MOCKS__). */
const mockControls = {
  getConfig: getMockConfig,
  setConfig: (patch: Partial<MockConfig>) => setMockConfig(patch),
  resetConfig: resetMockConfig,
  resetDb,
  /** Vence todas as sessões agora (testa a expiração durante a navegação) */
  expireSessions: expireAllSessions,
  /** Muda preço/estoque de um NFT (o tempo real da etapa 9 também avisa os clientes) */
  updateNft: updateNftMarket,
  realtime: realtimeServer,
}

declare global {
  interface Window {
    __KURIO_MOCKS__?: typeof mockControls
  }
}

export async function startMockWorker() {
  await worker.start({
    // Avisa só sobre chamadas à API sem handler; assets, fontes e o Vite passam direto
    onUnhandledRequest(request, print) {
      if (new URL(request.url).pathname.startsWith('/api')) print.warning()
    },
  })
  window.__KURIO_MOCKS__ = mockControls
}
