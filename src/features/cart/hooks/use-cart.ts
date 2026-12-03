import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { cartKeys, cartQueryOptions } from '../api/cart-queries'
import { addCartItem } from '../api/cart-service'

/** Carrinho atual (header, detalhe e, na etapa 4, a tela do carrinho). */
export function useCart() {
  return useQuery(cartQueryOptions())
}

/** Total de unidades para o contador do header. */
export function useCartCount() {
  return useQuery({ ...cartQueryOptions(), select: (cart) => cart.itemCount }).data ?? 0
}

/** Quantas unidades de uma edição já estão no carrinho (para limitar a quantidade no detalhe). */
export function useQuantityInCart(nftId: string, editionId: string | undefined) {
  return (
    useQuery({
      ...cartQueryOptions(),
      select: (cart) =>
        cart.items.find((item) => item.nftId === nftId && item.editionId === editionId)?.quantity ??
        0,
    }).data ?? 0
  )
}

/**
 * Adiciona ao carrinho. A resposta já é o carrinho atualizado: vai direto para o cache,
 * sem uma segunda requisição. Sem retry automático (mutations nunca repetem sozinhas).
 */
export function useAddToCart() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: addCartItem,
    onSuccess: (cart) => queryClient.setQueryData(cartKeys.all, cart),
  })
}
