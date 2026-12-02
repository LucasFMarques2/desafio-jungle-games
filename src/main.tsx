import { StrictMode, type ComponentType } from 'react'
import { createRoot } from 'react-dom/client'
import { env } from '@/shared/config/env'
import '@/styles/index.css'

/**
 * Ordem de carregamento importa:
 * o MSW precisa substituir o WebSocket global ANTES de o socket.io-client ser carregado,
 * porque o engine.io guarda o construtor do WebSocket no momento do import.
 * Por isso o app (que importa o socket.io-client) só é importado depois que o worker sobe.
 */
async function bootstrap() {
  let MockPanel: ComponentType | null = null

  if (env.enableMocks) {
    // Import dinâmico: o MSW só entra no bundle quando os mocks estão ligados
    const { startMockWorker } = await import('@/mocks/browser')
    await startMockWorker()
    ;({ MockPanel } = await import('@/mocks/panel/mock-panel'))
  }

  const { AppProviders } = await import('@/app/providers')

  const root = document.getElementById('root')
  if (!root) throw new Error('Elemento #root não encontrado')

  createRoot(root).render(
    <StrictMode>
      <AppProviders />
      {MockPanel && <MockPanel />}
    </StrictMode>,
  )
}

void bootstrap()
