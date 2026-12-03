import { Link, useRouter } from '@tanstack/react-router'
import { ArrowLeftIcon, ShoppingCartIcon } from 'lucide-react'
import { catalogSearchDefaults } from '@/features/catalog/model/catalog-search'
import { QueryErrorState } from '@/shared/components/query-error-state'
import { Skeleton } from '@/shared/ui/skeleton'
import { CartItemRow } from '../components/cart-item-row'
import { CartSuggestions } from '../components/cart-suggestions'
import { CartSummary, CartSummarySkeleton } from '../components/cart-summary'
import { useAcknowledgeCart, useCart } from '../hooks/use-cart'
import { cartColumnsClass } from '../model/cart-layout'

/** Carrinho: itens, cupom, resumo cotado pela API e sugestões. */
export function CartPage() {
  const router = useRouter()
  const cart = useCart()
  const acknowledge = useAcknowledgeCart()

  const priceChanged = cart.data?.items.some((item) => item.issue?.kind === 'price_changed')

  function goBack() {
    if (window.history.length > 1) router.history.back()
    else void router.navigate({ to: '/' })
  }

  return (
    <div className="mx-auto flex w-full max-w-[1248px] flex-col gap-16 pt-6 md:gap-24 md:px-6 md:pt-8">
      <div className="flex flex-col gap-6 md:gap-8">
        {/* Topo do mobile: voltar e título (no desktop o título fica só para leitores de tela) */}
        <div className="relative flex items-center justify-center px-6 md:contents">
          <button
            type="button"
            onClick={goBack}
            aria-label="Voltar"
            className="absolute left-6 grid size-[35px] place-items-center rounded-full bg-surface-card text-foreground md:hidden"
          >
            <ArrowLeftIcon aria-hidden="true" className="size-5" />
          </button>
          <h1 className="text-lg font-bold text-foreground md:sr-only">Carrinho de NFTs</h1>
        </div>

        {/* Desktop: trilha com mais respiro até a tabela (comentário #42) */}
        <nav aria-label="Trilha de navegação" className="hidden md:block">
          <ol className="flex items-center gap-1 text-[15px] leading-4 font-bold text-foreground">
            <li>
              <Link to="/" className="rounded-sm hover:text-text-accent">
                Início
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link to="/" hash="catalogo" className="rounded-sm hover:text-text-accent">
                Mercado
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page">Carrinho</li>
          </ol>
        </nav>

        {cart.isPending ? (
          <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_300px] md:gap-12 lg:grid-cols-[minmax(0,1fr)_327px] lg:gap-20">
            <div aria-busy="true" className="flex flex-col gap-3 px-6 md:px-0">
              <p role="status" className="sr-only">
                Carregando carrinho…
              </p>
              {Array.from({ length: 3 }, (_, index) => (
                <Skeleton key={index} className="h-[88px] w-full rounded-[10px] md:h-[62px]" />
              ))}
            </div>
            <CartSummarySkeleton />
          </div>
        ) : !cart.data ? (
          <div className="px-6 md:px-0">
            <QueryErrorState
              title="Não foi possível carregar o carrinho"
              error={cart.error}
              onRetry={() => void cart.refetch()}
              isRetrying={cart.isFetching}
            />
          </div>
        ) : cart.data.items.length === 0 ? (
          <div className="mx-6 flex flex-col items-center gap-4 rounded-lg border border-dashed border-border-soft px-6 py-16 text-center md:mx-0">
            <ShoppingCartIcon aria-hidden="true" className="size-10 text-text-secondary" />
            <h2 className="text-lg font-bold text-foreground">Seu carrinho está vazio</h2>
            <p className="max-w-sm text-sm leading-6 text-text-secondary">
              Explore o catálogo e adicione NFTs para finalizar a compra.
            </p>
            <Link
              to="/"
              search={catalogSearchDefaults}
              hash="catalogo"
              className="inline-flex h-10 items-center rounded-[6px] bg-primary px-5 text-base font-bold text-ink transition-colors hover:bg-primary/85"
            >
              Explorar NFTs
            </Link>
          </div>
        ) : (
          <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_300px] md:items-start md:gap-12 lg:grid-cols-[minmax(0,1fr)_327px] lg:gap-20">
            <section aria-labelledby="itens-titulo" className="flex flex-col gap-3 px-6 md:px-0">
              <h2 id="itens-titulo" className="sr-only">
                Itens do carrinho
              </h2>

              {cart.data.hasIssues && (
                <div
                  role="alert"
                  className="flex flex-col gap-3 rounded-[8px] border border-primary/60 bg-primary/10 p-4 text-sm text-foreground sm:flex-row sm:items-center sm:justify-between"
                >
                  <p>
                    Alguns itens mudaram desde que você os adicionou. Revise antes de finalizar.
                  </p>
                  {priceChanged && (
                    <button
                      type="button"
                      onClick={() => acknowledge.mutate()}
                      disabled={acknowledge.isPending}
                      className="h-9 shrink-0 rounded-[6px] bg-primary px-4 text-sm font-bold text-ink transition-colors hover:bg-primary/85 disabled:opacity-60"
                    >
                      Aceitar novos preços
                    </button>
                  )}
                </div>
              )}

              {/* Cabeçalho da tabela (desktop) */}
              <div
                aria-hidden="true"
                className={`hidden px-3 text-[15px] font-bold text-foreground ${cartColumnsClass}`}
              >
                <span>NFTs</span>
                <span>Preço</span>
                <span>Edições</span>
                <span>Total</span>
                <span />
              </div>

              <ul className="flex flex-col gap-3">
                {cart.data.items.map((item) => (
                  <CartItemRow key={item.id} item={item} />
                ))}
              </ul>
            </section>

            <div className="md:sticky md:top-6">
              <CartSummary cart={cart.data} />
            </div>
          </div>
        )}
      </div>

      {/* Só depois do carrinho: a troca skeleton → conteúdo acima não empurra as sugestões (CLS) */}
      {cart.data && <CartSuggestions excludeIds={cart.data.items.map((item) => item.nftId)} />}
    </div>
  )
}
