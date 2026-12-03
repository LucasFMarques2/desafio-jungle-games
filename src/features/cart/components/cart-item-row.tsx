import { Link } from '@tanstack/react-router'
import { Trash2Icon } from 'lucide-react'
import type { CartItem } from '@/shared/api/contracts/cart'
import { NftImage } from '@/shared/components/nft-image'
import { QuantityStepper } from '@/shared/components/quantity-stepper'
import { formatEth } from '@/shared/lib/money/eth'
import { showToast } from '@/shared/lib/toast'
import { cn } from '@/shared/lib/utils'
import { useRemoveCartItem, useUpdateCartItem } from '../hooks/use-cart'
import { cartColumnsClass } from '../model/cart-layout'
import { CartItemIssue } from './cart-item-issue'

/**
 * Item do carrinho. Desktop: linha da tabela (NFT, preço, edições, total, remover).
 * Mobile: card com imagem, edição, total da linha, quantidade e remover (sugestão #16).
 * Fundo único para a linha inteira (comentário #32); lixeira e stepper centralizados (#47, #49).
 */
export function CartItemRow({ item }: { item: CartItem }) {
  const update = useUpdateCartItem()
  const remove = useRemoveCartItem()
  const busy = update.isPending || remove.isPending
  const soldOut = item.issue?.kind === 'sold_out'
  // Pode sempre diminuir; aumentar até o estoque atual
  const max = Math.max(item.available, 1)

  function changeQuantity(quantity: number) {
    update.mutate(
      { itemId: item.id, quantity },
      { onError: (error) => showToast(error.message, 'error') },
    )
  }

  function handleRemove() {
    remove.mutate(item.id, {
      onSuccess: () => showToast(`${item.name} saiu do carrinho.`),
      onError: (error) => showToast(error.message, 'error'),
    })
  }

  return (
    <li
      aria-label={item.name}
      aria-busy={busy}
      className={cn(
        'flex flex-col gap-2 overflow-hidden rounded-[10px] bg-surface-card transition-opacity md:rounded-[4px] md:px-3 md:py-2',
        busy && 'opacity-70',
        item.issue && 'ring-1 ring-primary/60',
      )}
    >
      <div className={cn('flex items-stretch gap-3', cartColumnsClass)}>
        {/* NFT */}
        <div className="flex min-w-0 flex-1 items-stretch gap-3 md:items-center">
          <Link
            to="/nft/$nftId"
            params={{ nftId: item.nftId }}
            search={{ edicao: item.editionId }}
            tabIndex={-1}
            aria-hidden="true"
            className="block min-h-[88px] w-20 shrink-0 self-stretch overflow-hidden md:size-[46px] md:min-h-0 md:self-auto md:rounded-[4px]"
          >
            <NftImage
              image={item.image}
              alt=""
              sizes="80px"
              className={cn('size-full object-cover', soldOut && 'grayscale')}
            />
          </Link>
          <div className="flex min-w-0 flex-col justify-center gap-0.5 py-3 md:py-0">
            <Link
              to="/nft/$nftId"
              params={{ nftId: item.nftId }}
              search={{ edicao: item.editionId }}
              className="truncate rounded-sm text-sm font-bold text-foreground hover:text-text-accent"
            >
              {item.name}
            </Link>
            <p className="text-xs text-text-secondary">
              <span className="md:hidden">Edição: {item.editionLabel}</span>
              <span className="hidden md:inline">
                ID do token: {item.tokenId} · {item.editionLabel}
              </span>
            </p>
            {/* Mobile: total da linha logo abaixo do nome */}
            <p className="mt-1 text-lg font-bold text-text-accent md:hidden">
              <span className="sr-only">Total do item: </span>
              {formatEth(item.lineTotalEth)}
            </p>
          </div>
        </div>

        {/* Preço unitário (desktop) */}
        <p className="hidden text-sm font-bold text-text-accent md:block">
          <span className="sr-only">Preço unitário: </span>
          {formatEth(item.unitPriceEth)}
        </p>

        {/* Quantidade + remover (no mobile ficam juntos, à direita) */}
        <div className="flex shrink-0 flex-col items-center justify-center gap-2 pr-3 md:contents">
          <QuantityStepper
            size="xs"
            label={`Quantidade de ${item.name}`}
            value={item.quantity}
            max={max}
            onChange={changeQuantity}
            disabled={busy || soldOut}
            className="md:justify-self-start"
          />
          <p className="hidden text-sm font-bold text-text-accent md:block">
            <span className="sr-only">Total do item: </span>
            {formatEth(item.lineTotalEth)}
          </p>
          <button
            type="button"
            onClick={handleRemove}
            disabled={busy}
            aria-label={`Remover ${item.name} do carrinho`}
            className="grid size-8 place-items-center rounded-full text-text-secondary transition-colors hover:text-destructive disabled:opacity-50 md:justify-self-center"
          >
            <Trash2Icon aria-hidden="true" className="size-4" />
          </button>
        </div>
      </div>

      {item.issue && (
        <div className="px-3 pb-3 md:px-0 md:pb-1">
          <CartItemIssue item={item} />
        </div>
      )}
    </li>
  )
}
