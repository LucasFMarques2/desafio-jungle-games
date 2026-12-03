import { z } from 'zod'
import { ethAmountSchema } from '@/shared/lib/money/eth'
import { nftImageSchema } from './nft'

/**
 * Contrato REST do carrinho (documentado no ARCHITECTURE.md).
 * A resposta é sempre o carrinho inteiro já cotado: itens, cupom, subtotal, desconto, taxa e total.
 * Os valores vêm do servidor; a interface não recalcula preços, só exibe.
 *
 *   GET    /api/cart                     carrinho atual (visitante ou conta)
 *   POST   /api/cart/items               adiciona (soma na mesma edição)
 *   PATCH  /api/cart/items/:itemId       altera a quantidade
 *   DELETE /api/cart/items/:itemId       remove
 *   PUT    /api/cart/coupon              aplica cupom (422 inválido ou expirado)
 *   DELETE /api/cart/coupon              remove cupom
 *   POST   /api/cart/acknowledge         aceita os preços atuais (depois de uma mudança)
 */

/** Algo mudou desde que o item entrou no carrinho e precisa da atenção do usuário. */
export const cartItemIssueSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('price_changed'), previousPriceEth: ethAmountSchema }),
  z.object({ kind: z.literal('sold_out') }),
  z.object({ kind: z.literal('insufficient_stock'), available: z.number().int().nonnegative() }),
])
export type CartItemIssue = z.infer<typeof cartItemIssueSchema>

export const cartItemSchema = z.object({
  /** Uma linha por NFT + edição */
  id: z.string(),
  nftId: z.string(),
  editionId: z.string(),
  name: z.string(),
  tokenId: z.string(),
  editionLabel: z.string(),
  image: nftImageSchema,
  /** Preço atual da edição (o carrinho sempre reflete o catálogo) */
  unitPriceEth: ethAmountSchema,
  quantity: z.number().int().positive(),
  lineTotalEth: ethAmountSchema,
  /** Estoque atual da edição: limite da quantidade */
  available: z.number().int().nonnegative(),
  issue: cartItemIssueSchema.nullable(),
})
export type CartItem = z.infer<typeof cartItemSchema>

export const cartCouponSchema = z.object({
  code: z.string(),
  description: z.string(),
  /** false quando o carrinho deixou de cumprir a regra (ex.: pedido mínimo) */
  applicable: z.boolean(),
  message: z.string().nullable(),
})
export type CartCoupon = z.infer<typeof cartCouponSchema>

export const cartSchema = z.object({
  items: z.array(cartItemSchema),
  /** Soma das quantidades (contador do header) */
  itemCount: z.number().int().nonnegative(),
  coupon: cartCouponSchema.nullable(),
  subtotalEth: ethAmountSchema,
  discountEth: ethAmountSchema,
  /** Taxa de rede estimada do pedido */
  networkFeeEth: ethAmountSchema,
  totalEth: ethAmountSchema,
  /** Há item com problema: a finalização fica bloqueada até resolver */
  hasIssues: z.boolean(),
})
export type Cart = z.infer<typeof cartSchema>

/** POST /api/cart/items — soma à linha existente da mesma edição. */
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
