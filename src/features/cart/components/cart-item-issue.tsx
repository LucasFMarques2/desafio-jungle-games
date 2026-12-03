import { AlertTriangleIcon } from 'lucide-react'
import type { CartItem } from '@/shared/api/contracts/cart'
import { formatEth } from '@/shared/lib/money/eth'

/** Aviso de um item cujo preço ou estoque mudou desde que entrou no carrinho. */
export function CartItemIssue({ item }: { item: CartItem }) {
  if (!item.issue) return null

  const message =
    item.issue.kind === 'price_changed'
      ? `O preço mudou de ${formatEth(item.issue.previousPriceEth)} para ${formatEth(item.unitPriceEth)}.`
      : item.issue.kind === 'sold_out'
        ? 'Esta edição esgotou. Remova o item para continuar.'
        : `Só ${item.issue.available === 1 ? 'resta 1 unidade' : `restam ${item.issue.available} unidades`}. Ajuste a quantidade para continuar.`

  return (
    <p className="flex items-start gap-2 text-xs leading-5 text-text-accent">
      <AlertTriangleIcon aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
      {message}
    </p>
  )
}
