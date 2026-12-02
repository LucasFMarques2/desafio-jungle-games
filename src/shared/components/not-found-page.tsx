import { Link } from '@tanstack/react-router'

export function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-6xl flex-col items-start justify-center gap-4 px-6">
      <p className="text-sm font-medium text-neutral-400">Erro 404</p>
      <h1 className="text-3xl font-semibold">Página não encontrada</h1>
      <p className="text-neutral-400">O endereço que você acessou não existe ou foi removido.</p>
      <Link to="/" className="underline underline-offset-4">
        Voltar para o início
      </Link>
    </main>
  )
}
