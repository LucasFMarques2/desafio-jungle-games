import { useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useRouter } from '@tanstack/react-router'
import { AlertCircleIcon, ArrowLeftIcon, ShoppingCartIcon } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { useSession } from '@/features/auth/hooks/use-auth'
import {
  useFocusFirstInvalid,
  zodFieldErrors,
  type FieldErrors,
} from '@/features/auth/lib/form-errors'
import { cartKeys } from '@/features/cart/api/cart-queries'
import { useAcknowledgeCart, useCart } from '@/features/cart/hooks/use-cart'
import { catalogSearchDefaults } from '@/features/catalog/model/catalog-search'
import { useWallets } from '@/features/wallets/hooks/use-wallets'
import type { Collector } from '@/shared/api/contracts/checkout'
import type { NetworkSlug } from '@/shared/api/contracts/nft'
import { walletProviderLabels } from '@/shared/api/contracts/wallets'
import { isApiError } from '@/shared/api/errors'
import { QueryErrorState } from '@/shared/components/query-error-state'
import { Skeleton } from '@/shared/ui/skeleton'
import { CheckoutSummary } from '../components/checkout-summary'
import { CollectorForm } from '../components/collector-form'
import { ReviewDialog } from '../components/review-dialog'
import { WalletPicker } from '../components/wallet-picker'
import { useCheckoutQuote, usePlaceOrder } from '../hooks/use-place-order'
import { useWalletConnection } from '../hooks/use-wallet-connection'
import {
  initialCollectorValues,
  parseCollector,
  type CollectorField,
  type CollectorValues,
} from '../model/collector-form'

const FORM_ID = 'pagamento-form'

/**
 * Pagamento: dados do colecionador, carteira e rede, e o resumo cotado pela API.
 * "Confirmar compra" valida, conecta a carteira, renova a cotação e abre a revisão;
 * o pedido só é criado na revisão (com Idempotency-Key).
 */
export function CheckoutPage() {
  const router = useRouter()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { user } = useSession()
  const cart = useCart()
  const acknowledge = useAcknowledgeCart()
  const wallets = useWallets()

  const ready = cart.data && cart.data.items.length > 0 && !cart.data.hasIssues ? cart.data : null
  const quote = useCheckoutQuote(ready)
  const connection = useWalletConnection()
  const placeOrder = usePlaceOrder()

  const formRef = useRef<HTMLFormElement>(null)
  const walletGroupRef = useRef<HTMLFieldSetElement>(null)
  const focusFirstInvalid = useFocusFirstInvalid(formRef)

  const [values, setValues] = useState<CollectorValues>(() => initialCollectorValues(user))
  const [errors, setErrors] = useState<FieldErrors<CollectorField>>({})
  const [network, setNetwork] = useState<NetworkSlug | null>(null)
  const [walletId, setWalletId] = useState<string | null>(null)
  const [walletError, setWalletError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [preparing, setPreparing] = useState(false)
  // A revisão vale para uma cotação: se a cotação mudar (preço/estoque/cupom), ela não reabre sozinha
  const [reviewing, setReviewing] = useState<{ collector: Collector; quoteId: string } | null>(null)

  // Seleção efetiva: rede escolhida (ou a da carteira principal) e a carteira nessa rede
  const walletList = wallets.data ?? []
  const activeNetwork = network ?? walletList[0]?.network ?? null
  const networkWallets = walletList.filter((wallet) => wallet.network === activeNetwork)
  const selected =
    networkWallets.find((wallet) => wallet.id === walletId) ?? networkWallets[0] ?? null
  const connectedWalletId = connection.session?.walletId ?? null

  const busy = preparing || connection.isConnecting || placeOrder.isPending

  function update(field: CollectorField, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }))
  }

  function goBack() {
    if (window.history.length > 1) router.history.back()
    else void navigate({ to: '/carrinho' })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setFormError(null)
    setWalletError(null)

    const parsed = parseCollector(values)
    if (!parsed.success) {
      setErrors(zodFieldErrors<CollectorField>(parsed.error))
      focusFirstInvalid()
      return
    }
    setErrors({})
    if (!selected) {
      setWalletError('Escolha a carteira que vai pagar.')
      walletGroupRef.current?.focus()
      return
    }

    setPreparing(true)
    try {
      // 1. A carteira aprova a conexão (ou recusa)
      if (connectedWalletId !== selected.id) {
        try {
          await connection.connect(selected.id)
        } catch (error) {
          setWalletError(
            isApiError(error) ? error.message : 'Não foi possível conectar a carteira.',
          )
          walletGroupRef.current?.focus()
          return
        }
      }
      // 2. Cotação renovada: a revisão mostra preço, estoque, cupom e taxa atuais
      const fresh = await quote.refetch()
      if (!fresh.data) {
        void queryClient.invalidateQueries({ queryKey: cartKeys.all })
        setFormError(
          isApiError(fresh.error)
            ? fresh.error.message
            : 'Não foi possível atualizar os valores. Tente de novo.',
        )
        return
      }
      placeOrder.reset()
      setReviewing({ collector: parsed.data, quoteId: fresh.data.quoteId })
    } finally {
      setPreparing(false)
    }
  }

  function confirm() {
    if (!reviewing || !selected || !connection.session || !quote.data) return
    placeOrder.mutate(
      {
        quoteId: quote.data.quoteId,
        walletId: selected.id,
        walletSessionId: connection.session.id,
        network: selected.network,
        collector: reviewing.collector,
      },
      {
        onSuccess: (order) =>
          void navigate({ to: '/pedido/$orderId', params: { orderId: order.id }, replace: true }),
        onError: (error) => {
          if (!isApiError(error)) return
          if (error.kind === 'availability_conflict') {
            // Valores mudaram: fecha a revisão; a confirmação precisa ser feita de novo
            setReviewing(null)
            setFormError(
              'Preço, estoque ou cupom mudaram desde a revisão. Confira o novo resumo e confirme de novo.',
            )
          } else if (error.kind === 'conflict') {
            // Cotação vencida ou carteira desconectada: reconecta e revisa de novo
            connection.forget()
            setReviewing(null)
            setFormError(error.message)
          }
        },
      },
    )
  }

  const confirmLabel = connection.isConnecting
    ? `Conectando à ${selected ? walletProviderLabels[selected.provider] : 'carteira'}…`
    : preparing
      ? 'Atualizando valores…'
      : 'Confirmar compra'

  return (
    <div className="mx-auto flex w-full max-w-[1248px] flex-col gap-6 px-6 pt-6 pb-16 md:gap-8 md:pt-8">
      {/* Topo do mobile: voltar e título */}
      <div className="relative flex items-center justify-center md:hidden">
        <button
          type="button"
          onClick={goBack}
          aria-label="Voltar"
          className="absolute left-0 grid size-[35px] place-items-center rounded-full bg-surface-card text-foreground"
        >
          <ArrowLeftIcon aria-hidden="true" className="size-5" />
        </button>
        <h1 className="text-lg font-bold text-foreground">Pagamento</h1>
      </div>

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
          <li aria-current="page">Pagamento</li>
        </ol>
      </nav>

      {cart.isPending ? (
        <div aria-busy="true" className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
          <p role="status" className="sr-only">
            Carregando pagamento…
          </p>
          <Skeleton className="h-[420px] w-full" />
          <Skeleton className="h-[420px] w-full" />
        </div>
      ) : !cart.data ? (
        <QueryErrorState
          title="Não foi possível carregar o pagamento"
          error={cart.error}
          onRetry={() => void cart.refetch()}
          isRetrying={cart.isFetching}
        />
      ) : cart.data.items.length === 0 ? (
        <div className="flex flex-col items-center gap-4 rounded-lg border border-dashed border-border-soft px-6 py-16 text-center">
          <ShoppingCartIcon aria-hidden="true" className="size-10 text-text-secondary" />
          <h2 className="text-lg font-bold text-foreground">Nada para pagar</h2>
          <p className="max-w-sm text-sm leading-6 text-text-secondary">
            Seu carrinho está vazio. Adicione NFTs para finalizar a compra.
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
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-16">
          <CollectorForm
            ref={formRef}
            id={FORM_ID}
            values={values}
            errors={errors}
            onChange={update}
            onSubmit={handleSubmit}
            disabled={busy}
          />

          <aside aria-label="Resumo e pagamento" className="flex flex-col gap-8 lg:sticky lg:top-6">
            {formError && (
              <p
                role="alert"
                className="flex gap-2 rounded-[8px] border border-primary/60 bg-primary/10 p-3 text-sm text-foreground"
              >
                <AlertCircleIcon
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-primary"
                />
                {formError}
              </p>
            )}

            {cart.data.hasIssues ? (
              <div
                role="alert"
                className="flex flex-col gap-3 rounded-[8px] border border-primary/60 bg-primary/10 p-4 text-sm text-foreground"
              >
                <p>Alguns itens mudaram de preço ou estoque. Confira antes de pagar.</p>
                <div className="flex flex-wrap gap-3">
                  {cart.data.items.every(
                    (item) => !item.issue || item.issue.kind === 'price_changed',
                  ) && (
                    <button
                      type="button"
                      onClick={() => acknowledge.mutate()}
                      disabled={acknowledge.isPending}
                      className="h-9 rounded-[6px] bg-primary px-4 text-sm font-bold text-ink transition-colors hover:bg-primary/85 disabled:opacity-60"
                    >
                      Aceitar novos preços
                    </button>
                  )}
                  <Link
                    to="/carrinho"
                    className="inline-flex h-9 items-center rounded-[6px] border border-border px-4 text-sm font-bold text-foreground hover:border-primary"
                  >
                    Revisar carrinho
                  </Link>
                </div>
              </div>
            ) : quote.isError && !quote.data ? (
              <QueryErrorState
                title="Não foi possível calcular os valores"
                error={quote.error}
                onRetry={() => void quote.refetch()}
                isRetrying={quote.isFetching}
              />
            ) : (
              <CheckoutSummary
                quote={quote.data}
                isLoading={quote.isPending}
                coupon={cart.data.coupon}
              />
            )}

            <section aria-labelledby="carteira-titulo" className="flex flex-col gap-4">
              <h2 id="carteira-titulo" className="text-base font-bold text-foreground">
                Carteira e rede
              </h2>
              <WalletPicker
                wallets={wallets.data}
                isLoading={wallets.isPending}
                network={activeNetwork}
                onNetworkChange={(next) => {
                  setNetwork(next)
                  setWalletId(null)
                  setWalletError(null)
                }}
                selectedId={selected?.id ?? null}
                onSelect={(id) => {
                  setWalletId(id)
                  setWalletError(null)
                }}
                connectedWalletId={connectedWalletId}
                onDisconnect={connection.disconnect}
                disabled={busy}
                error={walletError}
                groupRef={walletGroupRef}
              />
            </section>

            <button
              type="submit"
              form={FORM_ID}
              disabled={!ready || !quote.data || walletList.length === 0 || busy}
              aria-busy={busy || undefined}
              className="h-[54px] rounded-full bg-[linear-gradient(135deg,#e89b55,#b8743d)] text-base font-bold text-ink transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 md:h-10 md:rounded-[6px] md:bg-primary md:bg-none md:text-sm"
            >
              {confirmLabel}
            </button>
          </aside>
        </div>
      )}

      {reviewing && selected && quote.data?.quoteId === reviewing.quoteId && (
        <ReviewDialog
          open
          onClose={() => setReviewing(null)}
          quote={quote.data}
          wallet={selected}
          collector={reviewing.collector}
          onConfirm={confirm}
          isSubmitting={placeOrder.isPending}
          error={placeOrder.isError ? placeOrder.error.message : null}
        />
      )}
    </div>
  )
}
