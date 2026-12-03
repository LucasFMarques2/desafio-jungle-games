import { Link } from '@tanstack/react-router'
import { Loader2Icon, SearchXIcon, XCircleIcon } from 'lucide-react'
import { catalogSearchDefaults } from '@/features/catalog/model/catalog-search'
import type { Order } from '@/shared/api/contracts/checkout'
import { formatEth } from '@/shared/lib/money/eth'
import { Skeleton } from '@/shared/ui/skeleton'
import { OrderCard } from './order-card'
import { OrderLines } from './order-lines'

const primaryLink =
  'inline-flex h-10 items-center justify-center rounded-[4px] bg-primary px-4 text-sm font-bold text-ink transition-colors hover:bg-primary/85'
const secondaryLink =
  'inline-flex h-10 items-center justify-center rounded-[4px] border border-border px-4 text-sm font-bold text-foreground transition-colors hover:border-primary'

/** Pendente: a rede ainda não confirmou. Sobrevive a refresh (o estado vem do servidor). */
export function OrderPending({ order }: { order: Order }) {
  return (
    <OrderCard label="Pedido em confirmação">
      <header role="status" className="flex flex-col items-center gap-3 text-center">
        <Loader2Icon
          aria-hidden="true"
          className="size-10 animate-spin text-primary motion-reduce:animate-none"
        />
        <h1 className="text-base font-bold text-foreground">Confirmando seu pagamento…</h1>
        <p className="text-xs leading-5 text-text-secondary">
          Aguardando a confirmação da rede. Pode recarregar ou fechar esta página: o pedido{' '}
          {order.id} não se perde.
        </p>
      </header>
      <OrderLines items={order.items} showQuantityHeader />
      <p className="text-right text-sm font-bold text-foreground">
        Total{' '}
        <span className="ml-3 text-text-accent tabular-nums">{formatEth(order.totalEth)}</span>
      </p>
    </OrderCard>
  )
}

/** Recusado: nada foi cobrado, o estoque voltou e os itens seguem no carrinho. */
export function OrderRefused({ order }: { order: Order }) {
  return (
    <OrderCard label="Pagamento recusado">
      <header className="flex flex-col items-center gap-3 text-center">
        <XCircleIcon aria-hidden="true" className="size-10 text-destructive" />
        <h1 className="text-base font-bold text-foreground">Pagamento recusado</h1>
        <p role="alert" className="text-sm leading-6 text-text-secondary">
          {order.failureReason ?? 'A carteira recusou o pagamento.'} Seus itens continuam no
          carrinho.
        </p>
        <p className="text-xs text-text-secondary">Pedido {order.id}</p>
      </header>
      <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Link to="/pagamento" className={primaryLink}>
          Tentar de novo
        </Link>
        <Link to="/carrinho" className={secondaryLink}>
          Ver carrinho
        </Link>
      </div>
    </OrderCard>
  )
}

/** Pedido inexistente ou de outra conta (a API responde 404 nos dois casos). */
export function OrderNotFound() {
  return (
    <OrderCard label="Pedido não encontrado">
      <header className="flex flex-col items-center gap-3 text-center">
        <SearchXIcon aria-hidden="true" className="size-10 text-text-secondary" />
        <h1 className="text-base font-bold text-foreground">Pedido não encontrado</h1>
        <p className="text-sm leading-6 text-text-secondary">
          Confira o endereço. Pedidos só aparecem para a conta que comprou.
        </p>
      </header>
      <Link
        to="/"
        search={catalogSearchDefaults}
        hash="catalogo"
        className={`${primaryLink} self-center`}
      >
        Explorar NFTs
      </Link>
    </OrderCard>
  )
}

export function OrderSkeleton() {
  return (
    <div aria-busy="true" className="mx-auto flex w-full max-w-[500px] flex-col gap-4">
      <p role="status" className="sr-only">
        Carregando pedido…
      </p>
      <Skeleton className="mx-auto size-14 rounded-full" />
      <Skeleton className="h-5 w-3/4 self-center" />
      <Skeleton className="h-12 w-full" />
      {Array.from({ length: 3 }, (_, index) => (
        <Skeleton key={index} className="h-[58px] w-full" />
      ))}
    </div>
  )
}
