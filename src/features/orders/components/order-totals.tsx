import { formatEth, type EthAmount } from '@/shared/lib/money/eth'
import { cn } from '@/shared/lib/utils'

interface OrderTotalsProps {
  subtotalEth: EthAmount
  discountEth: EthAmount
  networkFeeEth: EthAmount
  totalEth: EthAmount
  /** Rótulo do desconto (descrição do cupom quando há) */
  discountLabel?: string
  /** Antes de pagar a taxa é estimada; no recibo, é a cobrada */
  feeEstimated?: boolean
  className?: string
}

/** Valores exatamente como a API cotou (a tela não recalcula). */
export function OrderTotals({
  subtotalEth,
  discountEth,
  networkFeeEth,
  totalEth,
  discountLabel = 'Desconto do lançamento',
  feeEstimated = true,
  className,
}: OrderTotalsProps) {
  return (
    <dl className={cn('flex flex-col gap-3 text-sm text-foreground', className)}>
      <div className="flex justify-between gap-4">
        <dt>Subtotal</dt>
        <dd className="tabular-nums">{formatEth(subtotalEth)}</dd>
      </div>
      <div className="flex justify-between gap-4">
        <dt>{discountLabel}</dt>
        <dd className="tabular-nums">(-) {formatEth(discountEth)}</dd>
      </div>
      <div className="flex justify-between gap-4">
        <dt>Taxa de rede</dt>
        <dd className="flex flex-col items-end tabular-nums">
          {formatEth(networkFeeEth)}
          {feeEstimated && <span className="text-2xs text-text-accent">Taxa estimada</span>}
        </dd>
      </div>
      <div className="flex justify-between gap-4 border-t border-border-soft pt-4 text-base font-bold">
        <dt>Total</dt>
        <dd className="text-text-accent tabular-nums">{formatEth(totalEth)}</dd>
      </div>
    </dl>
  )
}
