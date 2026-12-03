import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRef } from 'react'
import { useSession } from '@/features/auth/hooks/use-auth'
import { cartKeys } from '@/features/cart/api/cart-queries'
import { ordersKeys } from '@/features/orders/api/orders-queries'
import type { CreateOrderBody } from '@/shared/api/contracts/checkout'
import { isApiError } from '@/shared/api/errors'
import { createOrder, createQuote } from '../api/checkout-service'

/** Repetições automáticas só para falhas transitórias (timeout, 5xx), sempre com a mesma chave. */
const MAX_RETRIES = 2

/** Gera a cotação que o usuário revisa antes de confirmar. Conflito = o carrinho mudou. */
export function useCreateQuote() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createQuote,
    onError: (error) => {
      if (isApiError(error) && error.kind === 'availability_conflict') {
        void queryClient.invalidateQueries({ queryKey: cartKeys.all })
      }
    },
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
      // Conflito de valores: o usuário precisa revisar; a próxima confirmação é outra tentativa
      if (isApiError(error) && !error.isRetryable) attempt.current = null
      if (isApiError(error) && error.kind === 'availability_conflict') {
        void queryClient.invalidateQueries({ queryKey: cartKeys.all })
      }
    },
  })
}
