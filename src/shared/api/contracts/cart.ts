import { z } from 'zod'
import { ethAmountSchema } from '@/shared/lib/money/eth'
import { nftImageSchema } from './nft'

/**
 * Contrato REST do carrinho (documentado no ARCHITECTURE.md).
 * Etapa 2: consultar e adicionar. Alterar quantidade, remover e cupom entram na etapa 4.
 */

export const cartItemSchema = z.object({
  /** Uma linha por NFT + edição */
  id: z.string(),
  nftId: z.string(),
  editionId: z.string(),
  name: z.string(),
  editionLabel: z.string(),
  image: nftImageSchema,
  /** Preço atual da edição (o carrinho sempre reflete o catálogo) */
  unitPriceEth: ethAmountSchema,
  quantity: z.number().int().positive(),
  /** Estoque atual da edição: limite da quantidade */
  available: z.number().int().nonnegative(),
})
export type CartItem = z.infer<typeof cartItemSchema>

export const cartSchema = z.object({
  items: z.array(cartItemSchema),
  /** Soma das quantidades (contador do header) */
  itemCount: z.number().int().nonnegative(),
  subtotalEth: ethAmountSchema,
})
export type Cart = z.infer<typeof cartSchema>

/** POST /api/cart/items — soma à linha existente da mesma edição. */
export const addCartItemBodySchema = z.object({
  nftId: z.string().min(1),
  editionId: z.string().min(1),
  quantity: z.number().int().min(1).max(99),
})
export type AddCartItemBody = z.infer<typeof addCartItemBodySchema>
