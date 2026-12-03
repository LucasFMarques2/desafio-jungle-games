import { z } from 'zod'
import { ethAmountSchema } from '@/shared/lib/money/eth'
import { nftImageSchema } from './nft'

export const cartItemIssueSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('price_changed'), previousPriceEth: ethAmountSchema }),
  z.object({ kind: z.literal('sold_out') }),
  z.object({ kind: z.literal('insufficient_stock'), available: z.number().int().nonnegative() }),
])
export type CartItemIssue = z.infer<typeof cartItemIssueSchema>

export const cartItemSchema = z.object({
  id: z.string(),
  nftId: z.string(),
  editionId: z.string(),
  name: z.string(),
  tokenId: z.string(),
  editionLabel: z.string(),
  image: nftImageSchema,
  unitPriceEth: ethAmountSchema,
  quantity: z.number().int().positive(),
  lineTotalEth: ethAmountSchema,
  available: z.number().int().nonnegative(),
  issue: cartItemIssueSchema.nullable(),
})
export type CartItem = z.infer<typeof cartItemSchema>

export const cartCouponSchema = z.object({
  code: z.string(),
  description: z.string(),
  applicable: z.boolean(),
  message: z.string().nullable(),
})
export type CartCoupon = z.infer<typeof cartCouponSchema>

export const cartSchema = z.object({
  items: z.array(cartItemSchema),
  itemCount: z.number().int().nonnegative(),
  coupon: cartCouponSchema.nullable(),
  subtotalEth: ethAmountSchema,
  discountEth: ethAmountSchema,
  networkFeeEth: ethAmountSchema,
  totalEth: ethAmountSchema,
  hasIssues: z.boolean(),
})
export type Cart = z.infer<typeof cartSchema>

export const addCartItemBodySchema = z.object({
  nftId: z.string().min(1),
  editionId: z.string().min(1),
  quantity: z.number().int().min(1).max(99),
})
export type AddCartItemBody = z.infer<typeof addCartItemBodySchema>

export const updateCartItemBodySchema = z.object({
  quantity: z.number().int().min(1, 'A quantidade mínima é 1.').max(99),
})
export type UpdateCartItemBody = z.infer<typeof updateCartItemBodySchema>

export const applyCouponBodySchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, 'Digite o código do cupom.')
    .max(32, 'Código muito longo.')
    .transform((value) => value.toUpperCase()),
})
export type ApplyCouponBody = z.input<typeof applyCouponBodySchema>
