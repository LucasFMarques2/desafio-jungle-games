import {
  cartSchema,
  type AddCartItemBody,
  type ApplyCouponBody,
  type Cart,
  type UpdateCartItemBody,
} from '@/shared/api/contracts/cart'
import { parseResponse } from '@/shared/api/parse-response'
import { apiClient } from '@/shared/lib/http/api-client'

const item = (itemId: string) => `/cart/items/${encodeURIComponent(itemId)}`

export async function fetchCart(signal?: AbortSignal): Promise<Cart> {
  const { data } = await apiClient.get('/cart', { signal })
  return parseResponse(cartSchema, data)
}

export async function addCartItem(body: AddCartItemBody): Promise<Cart> {
  const { data } = await apiClient.post('/cart/items', body)
  return parseResponse(cartSchema, data)
}

export async function updateCartItem(itemId: string, body: UpdateCartItemBody): Promise<Cart> {
  const { data } = await apiClient.patch(item(itemId), body)
  return parseResponse(cartSchema, data)
}

export async function removeCartItem(itemId: string): Promise<Cart> {
  const { data } = await apiClient.delete(item(itemId))
  return parseResponse(cartSchema, data)
}

export async function applyCoupon(body: ApplyCouponBody): Promise<Cart> {
  const { data } = await apiClient.put('/cart/coupon', body)
  return parseResponse(cartSchema, data)
}

export async function removeCoupon(): Promise<Cart> {
  const { data } = await apiClient.delete('/cart/coupon')
  return parseResponse(cartSchema, data)
}

export async function acknowledgeCart(): Promise<Cart> {
  const { data } = await apiClient.post('/cart/acknowledge')
  return parseResponse(cartSchema, data)
}
