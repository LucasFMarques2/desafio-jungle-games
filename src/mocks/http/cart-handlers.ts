import { http, HttpResponse, type DefaultBodyType, type PathParams } from 'msw'
import {
  addCartItemBodySchema,
  applyCouponBodySchema,
  updateCartItemBodySchema,
  type Cart,
  type CartCoupon,
  type CartItem,
  type CartItemIssue,
} from '@/shared/api/contracts/cart'
import type { ApiErrorBody } from '@/shared/api/errors'
import {
  compareEth,
  isSameEth,
  multiplyEth,
  percentOfEth,
  subtractEth,
  sumEth,
} from '@/shared/lib/money/eth'
import { authenticate, cartOwner, type AuthState } from '../auth/sessions'
import { getDb, updateDb, type MockCartLine, type MockDb } from '../db/store'
import { COUPONS, type MockCoupon } from '../fixtures/coupons'
import { apiError } from './responses'

type Body<T> = T | ApiErrorBody

/** Taxa de rede estimada por pedido (o Figma mostra 0.016 ETH) */
export const NETWORK_FEE_ETH = '0.016'

const SESSION_EXPIRED = 'Sua sessão expirou. Entre de novo.'

function units(count: number) {
  return count === 1 ? '1 unidade disponível' : `${count} unidades disponíveis`
}

function findCoupon(code: string) {
  return COUPONS.find((coupon) => coupon.code === code)
}

function isExpired(coupon: MockCoupon) {
  return new Date(coupon.expiresAt).getTime() < Date.now()
}

function couponDiscount(coupon: MockCoupon, subtotal: string): string {
  if (coupon.kind === 'percent') return percentOfEth(subtotal, Number(coupon.value))
  // Desconto fixo nunca passa do subtotal
  const fixed = String(coupon.value)
  return compareEth(fixed, subtotal) > 0 ? subtotal : fixed
}

function issueFor(line: MockCartLine, priceEth: string, available: number): CartItemIssue | null {
  if (available === 0) return { kind: 'sold_out' }
  if (line.quantity > available) return { kind: 'insufficient_stock', available }
  if (!isSameEth(line.priceSeenEth, priceEth)) {
    return { kind: 'price_changed', previousPriceEth: line.priceSeenEth }
  }
  return null
}

/**
 * Cotação completa do carrinho com os dados atuais do catálogo.
 * Preço e estoque nunca ficam congelados: mudanças viram "issues" que o usuário precisa ver.
 */
export function quoteCart(db: MockDb, owner: string): Cart {
  const lines = db.carts[owner] ?? []
  const items = lines.flatMap((line): CartItem[] => {
    const nft = db.nfts.find((item) => item.id === line.nftId)
    const edition = nft?.editions.find((item) => item.id === line.editionId)
    if (!nft || !edition) return []
    return [
      {
        id: line.id,
        nftId: nft.id,
        editionId: edition.id,
        name: nft.name,
        tokenId: nft.tokenId,
        editionLabel: edition.label,
        image: nft.image,
        unitPriceEth: edition.priceEth,
        quantity: line.quantity,
        lineTotalEth: multiplyEth(edition.priceEth, line.quantity),
        available: edition.available,
        issue: issueFor(line, edition.priceEth, edition.available),
      },
    ]
  })

  // Itens esgotados não entram no valor do pedido
  const billable = items.filter((item) => item.issue?.kind !== 'sold_out')
  const subtotalEth = sumEth(billable.map((item) => item.lineTotalEth))

  let coupon: CartCoupon | null = null
  let discountEth = '0'
  const code = db.cartCoupons[owner]
  const definition = code ? findCoupon(code) : undefined
  if (definition) {
    const belowMinimum =
      definition.minSubtotalEth !== null && compareEth(subtotalEth, definition.minSubtotalEth) < 0
    const expired = isExpired(definition)
    const applicable = !belowMinimum && !expired
    coupon = {
      code: definition.code,
      description: definition.description,
      applicable,
      message: expired
        ? 'Este cupom expirou.'
        : belowMinimum
          ? `Vale para pedidos a partir de ${definition.minSubtotalEth} ETH.`
          : null,
    }
    if (applicable) discountEth = couponDiscount(definition, subtotalEth)
  }

  const networkFeeEth = billable.length > 0 ? NETWORK_FEE_ETH : '0'
  return {
    items,
    itemCount: items.reduce((total, item) => total + item.quantity, 0),
    coupon,
    subtotalEth,
    discountEth,
    networkFeeEth,
    totalEth: sumEth([subtractEth(subtotalEth, discountEth), networkFeeEth]),
    hasIssues: items.some((item) => item.issue !== null),
  }
}

/** Dono do carrinho da requisição, ou null se a sessão expirou (resposta 401). */
function ownerOf(request: Request): { owner: string; auth: AuthState } | null {
  const auth = authenticate(request)
  if (auth.kind === 'expired') return null
  return { owner: cartOwner(request, auth), auth }
}

function fieldErrors(issues: Array<{ path: PropertyKey[]; message: string }>) {
  return Object.fromEntries(issues.map((issue) => [issue.path.join('.') || 'body', issue.message]))
}

async function readJson(request: Request) {
  return request.json().catch(() => null)
}

export const cartHandlers = [
  http.get<PathParams, DefaultBodyType, Body<Cart>>('/api/cart', ({ request }) => {
    const who = ownerOf(request)
    // Token vencido não cai no carrinho de visitante: o app precisa saber que a sessão expirou
    if (!who) return apiError('session_invalid', SESSION_EXPIRED)
    return HttpResponse.json<Cart>(quoteCart(getDb(), who.owner))
  }),

  http.post<PathParams, DefaultBodyType, Body<Cart>>('/api/cart/items', async ({ request }) => {
    const parsed = addCartItemBodySchema.safeParse(await readJson(request))
    if (!parsed.success) {
      return apiError(
        'validation_error',
        'Dados do item inválidos.',
        fieldErrors(parsed.error.issues),
      )
    }
    const who = ownerOf(request)
    if (!who) return apiError('session_invalid', SESSION_EXPIRED)

    const { nftId, editionId, quantity } = parsed.data
    const db = getDb()
    const nft = db.nfts.find((item) => item.id === nftId)
    if (!nft) return apiError('not_found', 'NFT não encontrado.')
    const edition = nft.editions.find((item) => item.id === editionId)
    if (!edition) return apiError('not_found', 'Edição não encontrada.')

    const lineId = `${nftId}:${editionId}`
    const inCart = db.carts[who.owner]?.find((line) => line.id === lineId)?.quantity ?? 0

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
      const lines = (draft.carts[who.owner] ??= [])
      const line = lines.find((item) => item.id === lineId)
      if (line) {
        line.quantity += quantity
        line.priceSeenEth = edition.priceEth
      } else {
        lines.push({ id: lineId, nftId, editionId, quantity, priceSeenEth: edition.priceEth })
      }
      return quoteCart(draft, who.owner)
    })
    return HttpResponse.json<Cart>(cart, { status: 201 })
  }),

  http.patch<{ itemId: string }, DefaultBodyType, Body<Cart>>(
    '/api/cart/items/:itemId',
    async ({ request, params }) => {
      const parsed = updateCartItemBodySchema.safeParse(await readJson(request))
      if (!parsed.success) {
        return apiError(
          'validation_error',
          'Quantidade inválida.',
          fieldErrors(parsed.error.issues),
        )
      }
      const who = ownerOf(request)
      if (!who) return apiError('session_invalid', SESSION_EXPIRED)

      const db = getDb()
      const line = db.carts[who.owner]?.find((item) => item.id === params.itemId)
      if (!line) return apiError('not_found', 'Este item não está mais no carrinho.')
      const edition = db.nfts
        .find((nft) => nft.id === line.nftId)
        ?.editions.find((item) => item.id === line.editionId)
      if (!edition) return apiError('not_found', 'Edição não encontrada.')

      const { quantity } = parsed.data
      // Diminuir sempre pode (é como o usuário resolve "estoque insuficiente"); aumentar respeita o estoque
      if (quantity > line.quantity && quantity > edition.available) {
        return apiError(
          'availability_conflict',
          edition.available === 0
            ? 'Esta edição esgotou.'
            : `Esta edição tem só ${units(edition.available)}.`,
          { quantity: `Máximo de ${edition.available}.` },
        )
      }

      const cart = updateDb((draft) => {
        const target = draft.carts[who.owner]?.find((item) => item.id === params.itemId)
        if (target) target.quantity = quantity
        return quoteCart(draft, who.owner)
      })
      return HttpResponse.json<Cart>(cart)
    },
  ),

  http.delete<{ itemId: string }, DefaultBodyType, Body<Cart>>(
    '/api/cart/items/:itemId',
    ({ request, params }) => {
      const who = ownerOf(request)
      if (!who) return apiError('session_invalid', SESSION_EXPIRED)
      // Idempotente: remover o que já não está lá devolve o carrinho atual
      const cart = updateDb((draft) => {
        draft.carts[who.owner] = (draft.carts[who.owner] ?? []).filter(
          (item) => item.id !== params.itemId,
        )
        return quoteCart(draft, who.owner)
      })
      return HttpResponse.json<Cart>(cart)
    },
  ),

  http.put<PathParams, DefaultBodyType, Body<Cart>>('/api/cart/coupon', async ({ request }) => {
    const parsed = applyCouponBodySchema.safeParse(await readJson(request))
    if (!parsed.success) {
      return apiError(
        'validation_error',
        'Digite o código do cupom.',
        fieldErrors(parsed.error.issues),
      )
    }
    const who = ownerOf(request)
    if (!who) return apiError('session_invalid', SESSION_EXPIRED)

    const coupon = findCoupon(parsed.data.code)
    if (!coupon) {
      return apiError('validation_error', 'Cupom inválido.', {
        code: 'Cupom inválido. Confira o código.',
      })
    }
    if (isExpired(coupon)) {
      return apiError('validation_error', 'Este cupom expirou.', { code: 'Este cupom expirou.' })
    }

    const cart = updateDb((draft) => {
      draft.cartCoupons[who.owner] = coupon.code
      return quoteCart(draft, who.owner)
    })
    return HttpResponse.json<Cart>(cart)
  }),

  http.delete<PathParams, DefaultBodyType, Body<Cart>>('/api/cart/coupon', ({ request }) => {
    const who = ownerOf(request)
    if (!who) return apiError('session_invalid', SESSION_EXPIRED)
    const cart = updateDb((draft) => {
      delete draft.cartCoupons[who.owner]
      return quoteCart(draft, who.owner)
    })
    return HttpResponse.json<Cart>(cart)
  }),

  http.post<PathParams, DefaultBodyType, Body<Cart>>('/api/cart/acknowledge', ({ request }) => {
    const who = ownerOf(request)
    if (!who) return apiError('session_invalid', SESSION_EXPIRED)
    // O usuário viu os preços novos: eles passam a ser a referência
    const cart = updateDb((draft) => {
      for (const line of draft.carts[who.owner] ?? []) {
        const edition = draft.nfts
          .find((nft) => nft.id === line.nftId)
          ?.editions.find((item) => item.id === line.editionId)
        if (edition) line.priceSeenEth = edition.priceEth
      }
      return quoteCart(draft, who.owner)
    })
    return HttpResponse.json<Cart>(cart)
  }),
]
