import { lazy, Suspense } from 'react'

const DevtoolsPanel = import.meta.env.DEV ? lazy(() => import('./devtools-panel')) : null

export function Devtools() {
  if (!DevtoolsPanel) return null

  return (
    <Suspense fallback={null}>
      <DevtoolsPanel />
    </Suspense>
  )
}
