import { Link } from '@tanstack/react-router'
import { CartIcon } from '@/shared/icons/icons'

interface CartLinkProps {
  count: number
}

export function CartLink({ count }: CartLinkProps) {
  const label = count > 0 ? `Carrinho, ${count} ${count === 1 ? 'item' : 'itens'}` : 'Carrinho'

  return (
    <Link to="/carrinho" aria-label={label} className="relative inline-flex rounded-sm p-0.5">
      <CartIcon className="text-foreground" />
      {count > 0 && (
        <span
          aria-hidden="true"
          className="absolute -top-0.5 left-[17px] grid size-4 place-items-center rounded-full bg-primary text-2xs leading-none font-medium text-ink"
        >
          {count > 9 ? '9+' : count}
        </span>
      )}
    </Link>
  )
}
