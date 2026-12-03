import { useState } from 'react'
import { OrderLines } from '@/features/orders/components/order-lines'
import { OrderTotals } from '@/features/orders/components/order-totals'
import { CouponForm } from '@/features/cart/components/coupon-form'
import type { CartCoupon } from '@/shared/api/contracts/cart'
import type { Quote } from '@/shared/api/contracts/checkout'
import { Skeleton } from '@/shared/ui/skeleton'

interface CheckoutSummaryProps {
  quote: Quote | undefined
  isLoading: boolean
  coupon: CartCoupon | null
}

/** "Seus NFTs": itens e valores da cotação, com o cupom recolhido em "Aplique aqui" (Figma). */
export function CheckoutSummary({ quote, isLoading, coupon }: CheckoutSummaryProps) {
  const [showCoupon, setShowCoupon] = useState(false)

  return (
    <section aria-labelledby="seus-nfts-titulo" className="flex flex-col gap-5">
      <h2 id="seus-nfts-titulo" className="text-base font-bold text-foreground">
        Seus NFTs
      </h2>

      {isLoading || !quote ? (
        <div aria-busy="true" className="flex flex-col gap-2">
          <p role="status" className="sr-only">
            Calculando valores…
          </p>
          {Array.from({ length: 2 }, (_, index) => (
            <Skeleton key={index} className="h-[58px] w-full" />
          ))}
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={`total-${index}`} className="h-5 w-full" />
          ))}
        </div>
      ) : (
        <>
          <OrderLines items={quote.items} />

          {coupon || showCoupon ? (
            <CouponForm coupon={coupon} />
          ) : (
            <p className="text-center text-xs text-foreground">
              Tem um código promocional?{' '}
              <button
                type="button"
                onClick={() => setShowCoupon(true)}
                className="rounded-sm text-text-accent underline-offset-4 hover:underline"
              >
                Aplique aqui
              </button>
            </p>
          )}

          <OrderTotals
            subtotalEth={quote.subtotalEth}
            discountEth={quote.discountEth}
            networkFeeEth={quote.networkFeeEth}
            totalEth={quote.totalEth}
            discountLabel={quote.coupon?.applicable ? quote.coupon.description : undefined}
          />
        </>
      )}
    </section>
  )
}
