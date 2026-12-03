import { ExternalLinkIcon } from 'lucide-react'
import { networkLabels } from '@/shared/api/contracts/nft'
import { walletProviderLabels } from '@/shared/api/contracts/wallets'
import type { Order } from '@/shared/api/contracts/checkout'
import { formatEth, isSameEth } from '@/shared/lib/money/eth'
import { cn } from '@/shared/lib/utils'
import { explorerNames, formatOrderDate, shortHash } from '../model/order-format'
import { OrderCard } from './order-card'
import { OrderLines } from './order-lines'
import { ThankYouIcon } from './thank-you-icon'

/** Divisórias da faixa de dados: 2 colunas no mobile, 4 no desktop (como no Figma). */
const factBorders = ['', 'border-l pl-3', 'md:border-l md:pl-3', 'border-l pl-3']

/**
 * Recibo de um pedido confirmado. Tudo vem do snapshot do pedido (preços e itens do momento
 * da compra): mudanças posteriores no catálogo não alteram o recibo.
 */
export function OrderReceipt({
  order,
}: {
  order: Order & { transaction: NonNullable<Order['transaction']> }
}) {
  const network = networkLabels[order.wallet.network]
  const facts = [
    { label: 'ID da transação', value: shortHash(order.transaction.hash) },
    { label: 'Data', value: formatOrderDate(order.updatedAt) },
    { label: 'Total', value: formatEth(order.totalEth) },
    { label: 'Carteira', value: walletProviderLabels[order.wallet.provider] },
  ]

  return (
    <OrderCard label="Recibo do pedido">
      <header className="flex flex-col items-center gap-4 text-center">
        <ThankYouIcon className="size-14 text-primary" />
        <h1 className="text-base font-bold text-text-accent">
          Seus NFTs agora estão na sua carteira
        </h1>
        <p className="text-xs text-text-secondary">Pedido {order.id}</p>
      </header>

      <dl className="-mx-5 grid grid-cols-2 gap-y-3 border-y border-border-soft px-5 py-3 md:grid-cols-4">
        {facts.map((fact, index) => (
          <div
            key={fact.label}
            className={cn('flex min-w-0 flex-col gap-0.5 border-border-soft', factBorders[index])}
          >
            <dt className="text-2xs text-text-secondary">{fact.label}</dt>
            <dd className="truncate text-xs text-foreground tabular-nums">{fact.value}</dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="detalhes-titulo" className="flex flex-col gap-3">
        <h2 id="detalhes-titulo" className="text-sm font-bold text-foreground">
          Detalhes da transação
        </h2>
        <OrderLines items={order.items} showQuantityHeader />

        <dl className="ml-auto flex w-full max-w-[240px] flex-col gap-2 text-sm text-foreground">
          {!isSameEth(order.discountEth, '0') && (
            <div className="flex justify-between gap-4">
              <dt>Desconto{order.couponCode ? ` (${order.couponCode})` : ''}</dt>
              <dd className="tabular-nums">(-) {formatEth(order.discountEth)}</dd>
            </div>
          )}
          <div className="flex justify-between gap-4">
            <dt>Taxa de rede</dt>
            <dd className="tabular-nums">{formatEth(order.networkFeeEth)}</dd>
          </div>
          <div className="flex justify-between gap-4 font-bold">
            <dt>Total</dt>
            <dd className="text-text-accent tabular-nums">{formatEth(order.totalEth)}</dd>
          </div>
        </dl>
      </section>

      <footer className="flex flex-col items-center gap-4 border-t border-border-soft pt-4 text-center">
        <p className="text-xs leading-5 text-text-accent">
          Transação confirmada na {network}. A propriedade foi transferida para sua carteira
          conectada e registrada na rede.
        </p>
        <a
          href={order.transaction.explorerUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-10 items-center gap-2 rounded-[4px] bg-primary px-4 text-sm font-bold text-ink transition-colors hover:bg-primary/85"
        >
          Ver no {explorerNames[order.wallet.network]}
          <ExternalLinkIcon aria-hidden="true" className="size-4" />
          <span className="sr-only">(abre em nova aba)</span>
        </a>
        <p className="text-2xs text-text-secondary">
          Ambiente de demonstração: a transação é simulada e o link pode não existir na rede.
        </p>
      </footer>
    </OrderCard>
  )
}
