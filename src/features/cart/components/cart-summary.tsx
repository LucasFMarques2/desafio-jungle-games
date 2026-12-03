import { Link, useNavigate } from '@tanstack/react-router'
import { useAuthDialog } from '@/features/auth/hooks/use-auth-dialog'
import { useSession } from '@/features/auth/hooks/use-auth'
import { catalogSearchDefaults } from '@/features/catalog/model/catalog-search'
import type { Cart } from '@/shared/api/contracts/cart'
import { formatEth } from '@/shared/lib/money/eth'
import { Skeleton } from '@/shared/ui/skeleton'
import { CouponForm } from './coupon-form'

/**
 * Resumo com os valores exatamente como a API cotou (a tela não recalcula).
 * "Conectar e finalizar" pede login antes (e volta direto para o pagamento) e fica bloqueado
 * enquanto houver item com preço ou estoque alterado.
 */
export function CartSummary({ cart }: { cart: Cart }) {
  const { isAuthenticated } = useSession()
  const { open } = useAuthDialog()
  const navigate = useNavigate()
  const canCheckout = cart.items.length > 0 && !cart.hasIssues

  function checkout() {
    if (!isAuthenticated) void open('entrar', { voltar: '/pagamento' })
    else void navigate({ to: '/pagamento' })
  }

  const discountLabel = cart.coupon?.applicable ? cart.coupon.description : 'Desconto do lançamento'

  return (
    <section
      aria-labelledby="resumo-titulo"
      className="flex flex-col gap-5 rounded-t-[30px] bg-surface-card px-6 pt-6 pb-8 md:rounded-none md:bg-transparent md:p-0"
    >
      <h2
        id="resumo-titulo"
        className="hidden border-b border-border-soft pb-3 text-lg font-bold text-foreground md:block"
      >
        Resumo da carteira
      </h2>

      <CouponForm coupon={cart.coupon} />

      <dl className="flex flex-col gap-3 text-sm text-foreground">
        <div className="flex justify-between gap-4">
          <dt>Subtotal</dt>
          <dd className="tabular-nums">{formatEth(cart.subtotalEth)}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt>{discountLabel}</dt>
          <dd className="tabular-nums">(-) {formatEth(cart.discountEth)}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt>Taxa de rede</dt>
          <dd className="flex flex-col items-end tabular-nums">
            {formatEth(cart.networkFeeEth)}
            <span className="text-2xs text-text-accent">Taxa estimada</span>
          </dd>
        </div>
        <div className="flex justify-between gap-4 border-t border-border-soft pt-4 text-base font-bold">
          <dt>Total</dt>
          <dd className="text-text-accent tabular-nums">{formatEth(cart.totalEth)}</dd>
        </div>
      </dl>

      {cart.hasIssues && (
        <p role="status" className="text-xs leading-5 text-text-accent">
          Revise os itens destacados para finalizar.
        </p>
      )}

      <button
        type="button"
        onClick={checkout}
        disabled={!canCheckout}
        className="h-[54px] rounded-full bg-[linear-gradient(135deg,#e89b55,#b8743d)] text-base font-bold text-ink transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 md:h-10 md:rounded-[6px] md:bg-primary md:bg-none md:text-sm"
      >
        Conectar e finalizar
      </button>
      <Link
        to="/"
        search={catalogSearchDefaults}
        hash="catalogo"
        className="hidden self-center rounded-sm text-sm text-text-accent underline-offset-4 hover:underline md:block"
      >
        Continuar explorando
      </Link>
    </section>
  )
}

export function CartSummarySkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-5 px-6 md:px-0">
      <Skeleton className="hidden h-7 w-48 md:block" />
      <Skeleton className="h-[45px] w-full md:h-9" />
      {Array.from({ length: 4 }, (_, index) => (
        <Skeleton key={index} className="h-5 w-full" />
      ))}
      <Skeleton className="h-[54px] w-full md:h-10" />
    </div>
  )
}
