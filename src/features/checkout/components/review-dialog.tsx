import { Dialog } from '@base-ui/react/dialog'
import { AlertCircleIcon, XIcon } from 'lucide-react'
import { OrderLines } from '@/features/orders/components/order-lines'
import { OrderTotals } from '@/features/orders/components/order-totals'
import { walletAccount, walletNetwork, walletTitle } from '@/features/wallets/model/wallet-labels'
import type { Collector, Quote } from '@/shared/api/contracts/checkout'
import type { Wallet } from '@/shared/api/contracts/wallets'
import { formatEth } from '@/shared/lib/money/eth'

interface ReviewDialogProps {
  open: boolean
  onClose: () => void
  quote: Quote
  wallet: Wallet
  collector: Collector
  onConfirm: () => void
  isSubmitting: boolean
  error: string | null
}

const timeFormat = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' })

/**
 * Revisão antes de pagar: itens, valores, carteira e dados do colecionador.
 * Mobile: tela cheia (como o login); desktop: diálogo central com faixa laranja.
 * Durante o envio não fecha (o pedido pode estar sendo criado) e o botão fica bloqueado.
 */
export function ReviewDialog({
  open,
  onClose,
  quote,
  wallet,
  collector,
  onConfirm,
  isSubmitting,
  error,
}: ReviewDialogProps) {
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next && !isSubmitting) onClose()
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-ink/60 backdrop-blur-md transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-ink transition duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0 md:inset-auto md:top-1/2 md:left-1/2 md:max-h-[calc(100dvh-2rem)] md:w-[540px] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-[8px] md:border md:border-border md:bg-surface-card md:shadow-2xl md:data-ending-style:scale-95 md:data-starting-style:scale-95">
          <Dialog.Close
            aria-label="Fechar"
            disabled={isSubmitting}
            className="absolute top-3 right-3 z-10 grid size-9 place-items-center rounded-full text-text-secondary transition-colors hover:text-text-accent disabled:opacity-40"
          >
            <XIcon aria-hidden="true" className="size-5" />
          </Dialog.Close>

          <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-6 [&>*]:shrink-0 pt-14 md:flex-none md:pt-8 pb-[calc(1.5rem+env(safe-area-inset-bottom))] md:px-8">
            <div className="flex flex-col gap-1 pr-8">
              <Dialog.Title className="text-lg font-bold text-foreground">
                Revise sua compra
              </Dialog.Title>
              <Dialog.Description className="text-xs leading-5 text-text-secondary">
                Confira os valores antes de pagar. Eles estão garantidos até{' '}
                {timeFormat.format(new Date(quote.expiresAt))}.
              </Dialog.Description>
            </div>

            <OrderLines items={quote.items} />

            <OrderTotals
              subtotalEth={quote.subtotalEth}
              discountEth={quote.discountEth}
              networkFeeEth={quote.networkFeeEth}
              totalEth={quote.totalEth}
              discountLabel={quote.coupon?.applicable ? quote.coupon.description : undefined}
            />

            <dl className="grid gap-4 rounded-[8px] border border-border-soft p-4 text-sm sm:grid-cols-2">
              <div className="flex min-w-0 flex-col gap-0.5">
                <dt className="text-xs text-text-secondary">Pagamento com</dt>
                <dd className="font-bold text-foreground">{walletTitle(wallet)}</dd>
                <dd className="truncate text-xs text-text-secondary">
                  {walletNetwork(wallet)} · {walletAccount(wallet)}
                </dd>
              </div>
              <div className="flex min-w-0 flex-col gap-0.5">
                <dt className="text-xs text-text-secondary">Colecionador</dt>
                <dd className="truncate font-bold text-foreground">{collector.displayName}</dd>
                <dd className="truncate text-xs text-text-secondary">
                  @{collector.username} · {collector.email}
                </dd>
              </div>
              {collector.note && (
                <div className="flex flex-col gap-0.5 sm:col-span-2">
                  <dt className="text-xs text-text-secondary">Observação</dt>
                  <dd className="text-xs leading-5 break-words text-foreground">
                    {collector.note}
                  </dd>
                </div>
              )}
            </dl>

            {error && (
              <p
                role="alert"
                className="flex gap-2 rounded-[6px] border border-destructive/40 px-3 py-2 text-sm text-destructive"
              >
                <AlertCircleIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                {error}
              </p>
            )}

            {/* Mobile: pagar em cima, voltar embaixo; desktop: lado a lado, pagar à direita */}
            <div className="flex shrink-0 flex-col gap-3 sm:flex-row-reverse sm:justify-start">
              <button
                type="button"
                onClick={onConfirm}
                disabled={isSubmitting}
                aria-busy={isSubmitting || undefined}
                className="h-[50px] rounded-full bg-[linear-gradient(135deg,#e89b55,#b8743d)] px-5 text-base font-bold text-ink transition-opacity hover:opacity-90 disabled:cursor-wait disabled:opacity-70 md:h-10 md:rounded-[6px] md:bg-primary md:bg-none md:text-sm"
              >
                {isSubmitting
                  ? 'Confirmando pagamento…'
                  : `${error ? 'Tentar de novo' : 'Pagar'} ${formatEth(quote.totalEth)}`}
              </button>
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="h-[50px] rounded-full border border-border px-5 text-sm font-bold text-foreground transition-colors hover:border-primary disabled:opacity-50 md:h-10 md:rounded-[6px]"
              >
                Voltar e editar
              </button>
            </div>
          </div>

          <div aria-hidden="true" className="hidden h-2.5 shrink-0 bg-primary md:block" />
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
