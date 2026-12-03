import {
  IDEMPOTENCY_HEADER,
  orderSchema,
  quoteSchema,
  type CreateOrderBody,
  type Order,
  type Quote,
} from '@/shared/api/contracts/checkout'
import { parseResponse } from '@/shared/api/parse-response'
import { apiClient } from '@/shared/lib/http/api-client'

export async function createQuote(): Promise<Quote> {
  const { data } = await apiClient.post('/checkout/quote')
  return parseResponse(quoteSchema, data)
}

export async function createOrder(body: CreateOrderBody, idempotencyKey: string): Promise<Order> {
  const { data } = await apiClient.post('/orders', body, {
    headers: { [IDEMPOTENCY_HEADER]: idempotencyKey },
  })
  return parseResponse(orderSchema, data)
}
