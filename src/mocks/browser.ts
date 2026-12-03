import { setupWorker } from 'msw/browser'
import { expireAllSessions } from './auth/sessions'
import { getMockConfig, resetMockConfig, setMockConfig, type MockConfig } from './config'
import { updateNftMarket } from './db/market'
import { resetDb } from './db/store'
import { handlers } from './handlers'
import { realtimeServer } from './realtime/server'

export const worker = setupWorker(...handlers)

const mockControls = {
  getConfig: getMockConfig,
  setConfig: (patch: Partial<MockConfig>) => setMockConfig(patch),
  resetConfig: resetMockConfig,
  resetDb,
  expireSessions: expireAllSessions,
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
    onUnhandledRequest(request, print) {
      if (new URL(request.url).pathname.startsWith('/api')) print.warning()
    },
  })
  window.__KURIO_MOCKS__ = mockControls
}
