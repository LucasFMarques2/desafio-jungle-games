import { z } from 'zod'
import { ethAmountSchema } from '@/shared/lib/money/eth'
import { orderStatuses } from './checkout'

/**
 * Eventos de tempo real (Socket.IO), documentados no ARCHITECTURE.md.
 * Todo evento tem `eventId` (para descartar duplicados) e a versão/data do recurso
 * (para descartar eventos antigos que cheguem depois de um mais novo).
 *
 * Cliente → servidor:
 *   session { token | null }   liga a conexão à conta (eventos de pedido só para o dono)
 * Servidor → cliente:
 *   nft.updated                preço/estoque mudou (público)
 *   order.updated              pedido do usuário mudou de estado (privado)
 */
export const REALTIME_EVENTS = {
  session: 'session',
  nftUpdated: 'nft.updated',
  orderUpdated: 'order.updated',
} as const

export const nftUpdatedEventSchema = z.object({
  eventId: z.string(),
  nftId: z.string(),
  /** Mesma versão do NftSummary/NftDetail: só aplica se for maior que a do cache */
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
  /** Conferido também no cliente: evento de outra conta é ignorado */
  userId: z.string(),
  status: z.enum(orderStatuses),
  updatedAt: z.iso.datetime(),
})
export type OrderUpdatedEvent = z.infer<typeof orderUpdatedEventSchema>

export const sessionMessageSchema = z.object({ token: z.string().nullable() })
