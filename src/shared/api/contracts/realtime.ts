import { z } from 'zod'
import { ethAmountSchema } from '@/shared/lib/money/eth'
import { orderStatuses } from './checkout'

export const REALTIME_EVENTS = {
  session: 'session',
  nftUpdated: 'nft.updated',
  orderUpdated: 'order.updated',
} as const

export const nftUpdatedEventSchema = z.object({
  eventId: z.string(),
  nftId: z.string(),
  version: z.number().int().positive(),
  priceEth: ethAmountSchema,
  previousPriceEth: ethAmountSchema.nullable(),
  available: z.number().int().nonnegative(),
  editions: z.array(
    z.object({
      id: z.string(),
      priceEth: ethAmountSchema,
      available: z.number().int().nonnegative(),
    }),
  ),
})
export type NftUpdatedEvent = z.infer<typeof nftUpdatedEventSchema>

export const orderUpdatedEventSchema = z.object({
  eventId: z.string(),
  orderId: z.string(),
  userId: z.string(),
  status: z.enum(orderStatuses),
  updatedAt: z.iso.datetime(),
})
export type OrderUpdatedEvent = z.infer<typeof orderUpdatedEventSchema>

export const sessionMessageSchema = z.object({ token: z.string().nullable() })
