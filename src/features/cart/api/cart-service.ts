import { cartSchema, type AddCartItemBody, type Cart } from '@/shared/api/contracts/cart'
import { parseResponse } from '@/shared/api/parse-response'
import { apiClient } from '@/shared/lib/http/api-client'

export async function fetchCart(signal?: AbortSignal): Promise<Cart> {
  const { data } = await apiClient.get('/cart', { signal })
  return parseResponse(cartSchema, data)
}

export async function addCartItem(body: AddCartItemBody): Promise<Cart> {
  const { data } = await apiClient.post('/cart/items', body)
  return parseResponse(cartSchema, data)
}
