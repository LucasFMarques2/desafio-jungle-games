import { StrictMode, type ComponentType } from 'react'
import { createRoot } from 'react-dom/client'
import robotoMonoLatin from '@fontsource-variable/roboto-mono/files/roboto-mono-latin-wght-normal.woff2?url'
import { env } from '@/shared/config/env'
import '@/styles/index.css'

function preloadFont(href: string) {
  const link = document.createElement('link')
  link.rel = 'preload'
  link.as = 'font'
  link.type = 'font/woff2'
  link.href = href
  link.crossOrigin = 'anonymous'
  document.head.append(link)
}

preloadFont(robotoMonoLatin)

async function bootstrap() {
  let MockPanel: ComponentType | null = null

  if (env.enableMocks) {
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
