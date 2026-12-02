import { lazy, Suspense } from 'react'

// Devtools só em desenvolvimento; fora dele o painel nem entra no bundle
const DevtoolsPanel = import.meta.env.DEV ? lazy(() => import('./devtools-panel')) : null

export function Devtools() {
  if (!DevtoolsPanel) return null

  return (
    <Suspense fallback={null}>
      <DevtoolsPanel />
    </Suspense>
  )
}
