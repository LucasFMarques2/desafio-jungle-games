import type { OrderLine } from '@/shared/api/contracts/checkout'
import { NftImage } from '@/shared/components/nft-image'
import { formatEth } from '@/shared/lib/money/eth'
import { cn } from '@/shared/lib/utils'

/** Itens de uma cotação ou pedido: arte, nome, token, quantidade e subtotal (pagamento, revisão, recibo). */
interface OrderLinesProps {
  items: OrderLine[]
  /** Coluna "Edições" no cabeçalho (recibo do Figma) */
  showQuantityHeader?: boolean
  className?: string
}

export function OrderLines({ items, showQuantityHeader = false, className }: OrderLinesProps) {
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div
        aria-hidden="true"
        className="flex items-center gap-3 pr-3 text-xs font-bold text-foreground md:text-sm"
      >
        <span className="flex-1">NFTs</span>
        {showQuantityHeader && <span>Edições</span>}
        <span className="w-[88px] text-right">Subtotal</span>
      </div>
      <ul className="flex flex-col gap-2">
        {items.map((item) => (
          <li
            key={`${item.nftId}:${item.editionId}`}
            className="flex items-center gap-3 rounded-[4px] bg-surface-card p-1.5 pr-3"
          >
            <NftImage
              image={item.image}
              alt=""
              sizes="46px"
              className="size-[46px] shrink-0 rounded-[4px] object-cover"
            />
            <div className="flex min-w-0 flex-1 flex-col">
              <p className="truncate text-sm font-bold text-foreground">{item.name}</p>
              <p className="truncate text-xs text-text-secondary">
                ID do token: {item.tokenId} · {item.editionLabel}
              </p>
            </div>
            <p className="shrink-0 text-xs text-text-secondary">
              <span className="sr-only">Quantidade: {item.quantity}</span>
              <span aria-hidden="true">(x {item.quantity})</span>
            </p>
            <p className="w-[88px] shrink-0 text-right text-sm font-bold text-text-accent tabular-nums">
              <span className="sr-only">Subtotal: </span>
              {formatEth(item.lineTotalEth)}
            </p>
          </li>
        ))}
      </ul>
    </div>
  )
}
