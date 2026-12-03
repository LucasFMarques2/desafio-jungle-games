import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef } from 'react'
import { useSession } from '@/features/auth/hooks/use-auth'
import { cartKeys } from '@/features/cart/api/cart-queries'
import { ordersKeys } from '@/features/orders/api/orders-queries'
import type { Cart } from '@/shared/api/contracts/cart'
import type { CreateOrderBody } from '@/shared/api/contracts/checkout'
import { isApiError } from '@/shared/api/errors'
import { cartSignature, checkoutKeys, quoteQueryOptions } from '../api/checkout-queries'
import { createOrder } from '../api/checkout-service'

/** Repetições automáticas só para falhas transitórias (timeout, 5xx), sempre com a mesma chave. */
const MAX_RETRIES = 2

/**
 * Cotação do carrinho atual. Só existe com carrinho pronto para pagar (com itens e sem avisos):
 * passe `null` enquanto não estiver.
 */
export function useCheckoutQuote(cart: Cart | null) {
  const { user } = useSession()
  const signature = cart ? cartSignature(cart) : ''
  return useQuery({
    ...quoteQueryOptions(user?.id ?? '', signature),
    enabled: cart !== null && user !== null,
  })
}

/**
 * Confirma a compra com Idempotency-Key.
 * A chave vale para uma tentativa (mesmo corpo): cliques repetidos e repetições depois de timeout
 * reaproveitam a chave e recebem o mesmo pedido. Corpo novo (nova cotação, outra carteira) = chave nova.
 */
export function usePlaceOrder() {
  const queryClient = useQueryClient()
  const { user } = useSession()
  const attempt = useRef<{ signature: string; key: string } | null>(null)

  function keyFor(body: CreateOrderBody) {
    const signature = JSON.stringify(body)
    if (attempt.current?.signature !== signature) {
      attempt.current = { signature, key: crypto.randomUUID() }
    }
    return attempt.current.key
  }

  return useMutation({
    mutationFn: (body: CreateOrderBody) => createOrder(body, keyFor(body)),
    retry: (failureCount, error) =>
      isApiError(error) && error.isRetryable && failureCount < MAX_RETRIES,
    retryDelay: (failureCount) => 500 * 2 ** failureCount,
    onSuccess: (order) => {
      if (user) queryClient.setQueryData(ordersKeys.detail(user.id, order.id), order)
      // A próxima compra começa outra tentativa
      attempt.current = null
    },
    onError: (error) => {
      if (!isApiError(error) || error.isRetryable) return
      // Conflito ou dado inválido: depois de revisar, a próxima confirmação é outra tentativa
      attempt.current = null
      if (error.kind === 'availability_conflict' || error.kind === 'conflict') {
        void queryClient.invalidateQueries({ queryKey: cartKeys.all })
        void queryClient.invalidateQueries({ queryKey: checkoutKeys.all })
      }
    },
  })
}
