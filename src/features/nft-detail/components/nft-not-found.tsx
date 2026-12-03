import { Link } from '@tanstack/react-router'
import { catalogSearchDefaults } from '@/features/catalog/model/catalog-search'

/** NFT inexistente (404 da API), inclusive em acesso direto pela URL. */
export function NftNotFound() {
  return (
    <section className="mx-auto flex min-h-[60vh] w-full max-w-[1200px] flex-col items-start justify-center gap-4 px-6 py-16">
      <p className="text-sm font-medium text-muted-foreground">Erro 404</p>
      <h1 className="text-3xl font-bold">NFT não encontrado</h1>
      <p className="text-muted-foreground">
        Este NFT não existe ou foi removido do mercado. Confira o endereço ou explore o catálogo.
      </p>
      <Link
        to="/"
        search={catalogSearchDefaults}
        hash="catalogo"
        className="inline-flex h-10 items-center rounded-[6px] bg-primary px-5 text-base font-bold text-ink transition-colors hover:bg-primary/85"
      >
        Ver todos os NFTs
      </Link>
    </section>
  )
}
