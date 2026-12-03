import { http, HttpResponse, type DefaultBodyType, type PathParams } from 'msw'
import { addCartItemBodySchema, type Cart, type CartItem } from '@/shared/api/contracts/cart'
import type { ApiErrorBody } from '@/shared/api/errors'
import { multiplyEth, sumEth } from '@/shared/lib/money/eth'
import { apiError } from './responses'
import { getDb, updateDb, type MockDb } from '../db/store'

type Body<T> = T | ApiErrorBody

/** Monta o carrinho com os dados atuais do catálogo (preço e estoque nunca ficam congelados). */
function toCart(db: MockDb): Cart {
  const items = db.cart.flatMap((line): CartItem[] => {
    const nft = db.nfts.find((item) => item.id === line.nftId)
    const edition = nft?.editions.find((item) => item.id === line.editionId)
    if (!nft || !edition) return []
    return [
      {
        id: line.id,
        nftId: nft.id,
        editionId: edition.id,
        name: nft.name,
        editionLabel: edition.label,
        image: nft.image,
        unitPriceEth: edition.priceEth,
        quantity: line.quantity,
        available: edition.available,
      },
    ]
  })

  return {
    items,
    itemCount: items.reduce((total, item) => total + item.quantity, 0),
    subtotalEth: sumEth(items.map((item) => multiplyEth(item.unitPriceEth, item.quantity))),
  }
}

function units(count: number) {
  return count === 1 ? '1 unidade disponível' : `${count} unidades disponíveis`
}

export const cartHandlers = [
  http.get<PathParams, DefaultBodyType, Body<Cart>>('/api/cart', () =>
    HttpResponse.json<Cart>(toCart(getDb())),
  ),

  http.post<PathParams, DefaultBodyType, Body<Cart>>('/api/cart/items', async ({ request }) => {
    const parsed = addCartItemBodySchema.safeParse(await request.json().catch(() => null))
    if (!parsed.success) {
      const fields = Object.fromEntries(
        parsed.error.issues.map((issue) => [issue.path.join('.') || 'body', issue.message]),
      )
      return apiError('validation_error', 'Dados do item inválidos.', fields)
    }

    const { nftId, editionId, quantity } = parsed.data
    const db = getDb()
    const nft = db.nfts.find((item) => item.id === nftId)
    if (!nft) return apiError('not_found', 'NFT não encontrado.')
    const edition = nft.editions.find((item) => item.id === editionId)
    if (!edition) return apiError('not_found', 'Edição não encontrada.')

    const lineId = `${nftId}:${editionId}`
    const inCart = db.cart.find((line) => line.id === lineId)?.quantity ?? 0

    if (edition.available === 0) {
      return apiError('availability_conflict', 'Esta edição esgotou.', { editionId })
    }
    if (inCart + quantity > edition.available) {
      const already = inCart > 0 ? ` Você já tem ${inCart} no carrinho.` : ''
      return apiError(
        'availability_conflict',
        `Esta edição tem só ${units(edition.available)}.${already}`,
        { quantity: `Máximo de ${edition.available - inCart}.` },
      )
    }

    const cart = updateDb((draft) => {
      const line = draft.cart.find((item) => item.id === lineId)
      if (line) line.quantity += quantity
      else draft.cart.push({ id: lineId, nftId, editionId, quantity })
      return toCart(draft)
    })
    return HttpResponse.json<Cart>(cart, { status: 201 })
  }),
]
