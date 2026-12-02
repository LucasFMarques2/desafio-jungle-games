import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { AppProviders } from '@/app/providers'
import { env } from '@/shared/config/env'
import '@/styles/index.css'

async function enableMocking() {
  if (!env.enableMocks) return
  // Import dinâmico: o MSW só entra no bundle quando os mocks estão ligados
  const { startMockWorker } = await import('@/mocks/browser')
  await startMockWorker()
}

enableMocking().then(() => {
  const root = document.getElementById('root')
  if (!root) throw new Error('Elemento #root não encontrado')

  createRoot(root).render(
    <StrictMode>
      <AppProviders />
    </StrictMode>,
  )
})
