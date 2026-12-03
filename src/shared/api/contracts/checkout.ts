import { z } from 'zod'
import { ethAmountSchema } from '@/shared/lib/money/eth'
import { emailSchema, usernameSchema } from './auth'
import { cartCouponSchema } from './cart'
import { networkSlugs, nftImageSchema } from './nft'
import { walletProviders, walletRoles } from './wallets'

export const orderLineSchema = z.object({
  nftId: z.string(),
  editionId: z.string(),
  name: z.string(),
  tokenId: z.string(),
  editionLabel: z.string(),
  image: nftImageSchema,
  unitPriceEth: ethAmountSchema,
  quantity: z.number().int().positive(),
  lineTotalEth: ethAmountSchema,
})
export type OrderLine = z.infer<typeof orderLineSchema>

export const quoteSchema = z.object({
  quoteId: z.string(),
  expiresAt: z.iso.datetime(),
  items: z.array(orderLineSchema).min(1),
  coupon: cartCouponSchema.nullable(),
  subtotalEth: ethAmountSchema,
  discountEth: ethAmountSchema,
  networkFeeEth: ethAmountSchema,
  totalEth: ethAmountSchema,
})
export type Quote = z.infer<typeof quoteSchema>

export const collectorSchema = z.object({
  displayName: z.string().trim().min(2, 'Digite seu nome de exibição.').max(40),
  username: usernameSchema,
  email: emailSchema,
  referralCode: z
    .string()
    .trim()
    .max(20, 'Use no máximo 20 caracteres.')
    .regex(/^[A-Za-z0-9-]*$/, 'Use só letras, números e hífen.')
    .optional(),
  note: z.string().trim().max(280, 'Use no máximo 280 caracteres.').optional(),
})
export type Collector = z.infer<typeof collectorSchema>

export const createOrderBodySchema = z.object({
  quoteId: z.string().min(1),
  walletId: z.string().min(1),
  walletSessionId: z.string().min(1, 'Conecte a carteira antes de confirmar.'),
  network: z.enum(networkSlugs),
  collector: collectorSchema,
})
export type CreateOrderBody = z.infer<typeof createOrderBodySchema>

export const orderStatuses = ['pending', 'confirmed', 'refused'] as const
export type OrderStatus = (typeof orderStatuses)[number]

export const orderSchema = z.object({
  id: z.string(),
  status: z.enum(orderStatuses),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  items: z.array(orderLineSchema),
  couponCode: z.string().nullable(),
  subtotalEth: ethAmountSchema,
  discountEth: ethAmountSchema,
  networkFeeEth: ethAmountSchema,
  totalEth: ethAmountSchema,
  wallet: z.object({
    role: z.enum(walletRoles),
    provider: z.enum(walletProviders),
    network: z.enum(networkSlugs),
    address: z.string(),
    ensName: z.string().nullable(),
  }),
  collector: collectorSchema,
  transaction: z.object({ hash: z.string(), explorerUrl: z.string() }).nullable(),
  failureReason: z.string().nullable(),
})
export type Order = z.infer<typeof orderSchema>

export const IDEMPOTENCY_HEADER = 'Idempotency-Key'
