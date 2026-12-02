import { Button } from '@/shared/ui/button'

// Placeholder: a tela Início é construída na etapa 1.
// Os elementos abaixo só servem para conferir o tema do Figma aplicado ao shadcn/ui.
export function HomePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-6xl flex-col justify-center gap-6 px-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-display font-bold">Marketplace de NFTs</h1>
        <p className="text-muted-foreground">Início em construção.</p>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button>Primário</Button>
        <Button variant="secondary">Secundário</Button>
        <Button variant="outline">Contorno</Button>
        <Button variant="ghost">Fantasma</Button>
      </div>

      <div className="grid max-w-md gap-3 rounded-lg border bg-card p-4">
        <div className="bg-shimmer animate-shimmer h-40 rounded-md" aria-hidden="true" />
        <div className="bg-shimmer animate-shimmer h-4 w-2/3 rounded-sm" aria-hidden="true" />
        <p className="text-sm text-text-accent">
          Skeleton com shimmer (sem animação com movimento reduzido)
        </p>
      </div>
    </main>
  )
}
