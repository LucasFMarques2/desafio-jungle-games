import { orderSchema, type Order } from '@/shared/api/contracts/checkout'
import { parseResponse } from '@/shared/api/parse-response'
import { apiClient } from '@/shared/lib/http/api-client'

export async function fetchOrder(orderId: string, signal?: AbortSignal): Promise<Order> {
  const { data } = await apiClient.get(`/orders/${encodeURIComponent(orderId)}`, { signal })
  return parseResponse(orderSchema, data)
}
