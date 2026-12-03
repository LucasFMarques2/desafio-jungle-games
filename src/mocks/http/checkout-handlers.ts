import { http, HttpResponse, type DefaultBodyType, type PathParams } from 'msw'
import type { Cart } from '@/shared/api/contracts/cart'
import {
  createOrderBodySchema,
  IDEMPOTENCY_HEADER,
  type CreateOrderBody,
  type Order,
  type OrderLine,
  type Quote,
} from '@/shared/api/contracts/checkout'
import { networkLabels, type NetworkSlug } from '@/shared/api/contracts/nft'
import type { ApiErrorBody } from '@/shared/api/errors'
import { authenticate } from '../auth/sessions'
import { getMockConfig } from '../config'
import { getDb, updateDb, type MockDb, type MockOrder } from '../db/store'
import type { MockNft } from '../fixtures/nfts'
import { publishNftUpdated, publishOrderUpdated } from '../realtime/events'
import { quoteCart } from './cart-handlers'
import { apiError } from './responses'

type Body<T> = T | ApiErrorBody

const SESSION_REQUIRED = 'Entre na sua conta para finalizar a compra.'

/** Por quanto tempo a cotação vale */
export const QUOTE_TTL_MS = 10 * 60 * 1000
/** Tempo simulado até a rede confirmar (ou a carteira recusar) o pagamento */
export const SETTLE_DELAY_MS = 1_500

const explorers: Record<NetworkSlug, string> = {
  ethereum: 'https://etherscan.io/tx/',
  polygon: 'https://polygonscan.com/tx/',
  solana: 'https://solscan.io/tx/',
}

function fieldErrors(issues: Array<{ path: PropertyKey[]; message: string }>) {
  return Object.fromEntries(issues.map((issue) => [issue.path.join('.') || 'body', issue.message]))
}

async function readJson(request: Request) {
  return request.json().catch(() => null)
}

function randomHex(bytes: number) {
  const values = crypto.getRandomValues(new Uint8Array(bytes))
  return Array.from(values, (value) => value.toString(16).padStart(2, '0')).join('')
}

/** Tudo o que, se mudar, exige nova confirmação: itens, quantidades, preços, cupom e totais. */
function cartSignature(cart: Cart) {
  return JSON.stringify({
    items: cart.items.map((item) => [item.nftId, item.editionId, item.quantity, item.unitPriceEth]),
    coupon: cart.coupon?.applicable ? cart.coupon.code : null,
    subtotal: cart.subtotalEth,
    discount: cart.discountEth,
    fee: cart.networkFeeEth,
    total: cart.totalEth,
  })
}

function toOrderLines(cart: Cart): OrderLine[] {
  return cart.items.map((item) => ({
    nftId: item.nftId,
    editionId: item.editionId,
    name: item.name,
    tokenId: item.tokenId,
    editionLabel: item.editionLabel,
    image: item.image,
    unitPriceEth: item.unitPriceEth,
    quantity: item.quantity,
    lineTotalEth: item.lineTotalEth,
  }))
}

/** Reserva (-1) ou devolve (+1) estoque. Devolve cópias dos NFTs alterados para o tempo real. */
function adjustStock(db: MockDb, lines: OrderLine[], direction: 1 | -1): MockNft[] {
  const changed = new Map<string, MockNft>()
  for (const line of lines) {
    const nft = db.nfts.find((item) => item.id === line.nftId)
    const edition = nft?.editions.find((item) => item.id === line.editionId)
    if (!nft || !edition) continue
    edition.available = Math.max(0, edition.available + direction * line.quantity)
    nft.available = nft.editions.reduce((total, item) => total + item.available, 0)
    nft.version += 1
    changed.set(nft.id, nft)
  }
  return [...changed.values()].map((nft) => structuredClone(nft))
}

interface Settled {
  orders: MockOrder[]
  nfts: MockNft[]
}

function publishSettled({ orders, nfts }: Settled) {
  nfts.forEach(publishNftUpdated)
  orders.forEach(publishOrderUpdated)
}

/**
 * Liquida os pedidos pendentes cujo prazo passou (o "servidor" faria isso em segundo plano).
 * Confirmado: tira do carrinho só as quantidades compradas. Recusado: devolve o estoque reservado.
 */
function settleDueOrders(db: MockDb): Settled {
  const now = Date.now()
  const settled: Settled = { orders: [], nfts: [] }
  for (const record of db.orders) {
    if (record.order.status !== 'pending' || record.settleAt > now) continue
    const { order } = record
    order.updatedAt = new Date().toISOString()

    if (record.outcome === 'refused') {
      order.status = 'refused'
      order.failureReason = 'O pagamento foi recusado na carteira. Nenhum valor foi cobrado.'
      settled.nfts.push(...adjustStock(db, order.items, 1))
      settled.orders.push(structuredClone(record))
      continue
    }

    order.status = 'confirmed'
    const hash = order.wallet.network === 'solana' ? randomHex(32) : `0x${randomHex(32)}`
    order.transaction = { hash, explorerUrl: `${explorers[order.wallet.network]}${hash}` }

    const owner = `user:${record.userId}`
    const lines = db.carts[owner] ?? []
    for (const bought of order.items) {
      const line = lines.find(
        (item) => item.nftId === bought.nftId && item.editionId === bought.editionId,
      )
      if (line) line.quantity -= bought.quantity
    }
    db.carts[owner] = lines.filter((item) => item.quantity > 0)
    // O cupom foi usado neste pedido
    if (order.couponCode && db.cartCoupons[owner] === order.couponCode) delete db.cartCoupons[owner]
    settled.orders.push(structuredClone(record))
  }
  return settled
}

/** Liquida o que venceu e publica os eventos (chamado pelo timer e pelas consultas). */
function settleAndPublish() {
  publishSettled(updateDb(settleDueOrders))
}

function findOrder(userId: string, predicate: (record: MockOrder) => boolean) {
  settleAndPublish()
  return getDb().orders.find((record) => record.userId === userId && predicate(record)) ?? null
}

function requestSignature(body: CreateOrderBody) {
  return JSON.stringify(body)
}

export const checkoutHandlers = [
  /** Revalida o carrinho e congela os valores que o usuário vai revisar e confirmar. */
  http.post<PathParams, DefaultBodyType, Body<Quote>>('/api/checkout/quote', ({ request }) => {
    const auth = authenticate(request)
    if (auth.kind !== 'user') return apiError('session_invalid', SESSION_REQUIRED)

    const cart = quoteCart(getDb(), `user:${auth.user.id}`)
    if (cart.items.length === 0) return apiError('conflict', 'Seu carrinho está vazio.')
    if (cart.hasIssues) {
      return apiError(
        'availability_conflict',
        'Alguns itens do carrinho mudaram de preço ou estoque. Revise o carrinho antes de pagar.',
      )
    }

    const quote = updateDb((db) => {
      db.quotes = db.quotes.filter((item) => item.expiresAt > Date.now())
      const expiresAt = Date.now() + QUOTE_TTL_MS
      const created: Quote = {
        quoteId: `q-${crypto.randomUUID()}`,
        expiresAt: new Date(expiresAt).toISOString(),
        items: toOrderLines(cart),
        coupon: cart.coupon,
        subtotalEth: cart.subtotalEth,
        discountEth: cart.discountEth,
        networkFeeEth: cart.networkFeeEth,
        totalEth: cart.totalEth,
      }
      db.quotes.push({
        userId: auth.user.id,
        expiresAt,
        signature: cartSignature(cart),
        quote: created,
      })
      return created
    })
    return HttpResponse.json<Quote>(quote, { status: 201 })
  }),

  /**
   * Cria o pedido. Idempotency-Key obrigatória:
   * - mesma chave e mesmo corpo → o mesmo pedido (200), sem cobrar de novo;
   * - mesma chave e corpo diferente → 409 conflict.
   */
  http.post<PathParams, DefaultBodyType, Body<Order>>('/api/orders', async ({ request }) => {
    const auth = authenticate(request)
    if (auth.kind !== 'user') return apiError('session_invalid', SESSION_REQUIRED)
    const userId = auth.user.id

    const key = request.headers.get(IDEMPOTENCY_HEADER)?.trim() ?? ''
    if (key.length < 8 || key.length > 128) {
      return apiError('validation_error', 'Cabeçalho Idempotency-Key ausente ou inválido.', {
        [IDEMPOTENCY_HEADER]: 'Envie uma chave única por tentativa de compra.',
      })
    }

    const parsed = createOrderBodySchema.safeParse(await readJson(request))
    if (!parsed.success) {
      return apiError(
        'validation_error',
        'Confira os dados do pedido.',
        fieldErrors(parsed.error.issues),
      )
    }
    const body = parsed.data
    const signature = requestSignature(body)

    const existing = findOrder(userId, (record) => record.idempotencyKey === key)
    if (existing) {
      if (existing.requestSignature !== signature) {
        return apiError('conflict', 'Esta tentativa de compra já foi usada com outros dados.')
      }
      return HttpResponse.json<Order>(existing.order, { status: 200 })
    }

    const db = getDb()
    const stored = db.quotes.find(
      (item) => item.quote.quoteId === body.quoteId && item.userId === userId,
    )
    if (!stored || stored.expiresAt <= Date.now()) {
      return apiError('conflict', 'A cotação expirou. Revise o pedido e confirme de novo.')
    }

    const wallet = db.wallets.find((item) => item.id === body.walletId && item.userId === userId)
    if (!wallet) return apiError('not_found', 'Carteira não encontrada.')
    if (wallet.network !== body.network) {
      return apiError('validation_error', 'A rede escolhida não é a da carteira.', {
        network: `Esta carteira opera na rede ${networkLabels[wallet.network]}.`,
      })
    }
    const walletSession = db.walletSessions.find(
      (item) =>
        item.id === body.walletSessionId && item.walletId === wallet.id && item.userId === userId,
    )
    if (!walletSession) {
      return apiError('conflict', 'A carteira foi desconectada. Conecte de novo para confirmar.')
    }

    // Revalidação final: preço, estoque, cupom e taxa precisam ser os mesmos que o usuário confirmou
    const current = quoteCart(db, `user:${userId}`)
    if (current.hasIssues || cartSignature(current) !== stored.signature) {
      return apiError(
        'availability_conflict',
        'Preço, estoque ou cupom mudaram desde a revisão. Confira os valores e confirme de novo.',
      )
    }

    const { quote } = stored
    const now = new Date().toISOString()
    let reserved: MockNft[] = []
    const record = updateDb((draft) => {
      // Reserva o estoque já na criação: dois pedidos não compram a mesma unidade
      reserved = adjustStock(draft, quote.items, -1)
      draft.quotes = draft.quotes.filter((item) => item.quote.quoteId !== quote.quoteId)
      const created: MockOrder = {
        userId,
        idempotencyKey: key,
        requestSignature: signature,
        settleAt: Date.now() + SETTLE_DELAY_MS,
        outcome: getMockConfig().scenario === 'payment-refused' ? 'refused' : 'confirmed',
        order: {
          id: `KUR-${randomHex(4).toUpperCase()}`,
          status: 'pending',
          createdAt: now,
          updatedAt: now,
          items: quote.items,
          couponCode: quote.coupon?.applicable ? quote.coupon.code : null,
          subtotalEth: quote.subtotalEth,
          discountEth: quote.discountEth,
          networkFeeEth: quote.networkFeeEth,
          totalEth: quote.totalEth,
          wallet: {
            role: wallet.role,
            provider: wallet.provider,
            network: wallet.network,
            address: wallet.address,
            ensName: wallet.ensName,
          },
          collector: body.collector,
          transaction: null,
          failureReason: null,
        },
      }
      draft.orders.push(created)
      return created
    })
    reserved.forEach(publishNftUpdated)
    // O "servidor" liquida sozinho depois do prazo e avisa pelo tempo real; se a página
    // recarregar antes, a próxima consulta liquida do mesmo jeito (o timer é só um atalho)
    window.setTimeout(settleAndPublish, SETTLE_DELAY_MS + 50)

    // O pedido existe, mas a resposta "se perde": o app repete com a mesma chave e recebe o mesmo pedido
    if (getMockConfig().scenario === 'order-timeout') {
      return apiError('transient_failure', 'O servidor demorou para responder. Tentando de novo…')
    }
    return HttpResponse.json<Order>(record.order, { status: 201 })
  }),

  /** Estado do pedido (pendente → confirmado/recusado). Pedido de outra conta = 404. */
  http.get<{ orderId: string }, DefaultBodyType, Body<Order>>(
    '/api/orders/:orderId',
    ({ request, params }) => {
      const auth = authenticate(request)
      if (auth.kind !== 'user') return apiError('session_invalid', SESSION_REQUIRED)
      const record = findOrder(auth.user.id, (item) => item.order.id === params.orderId)
      if (!record) return apiError('not_found', 'Pedido não encontrado.')
      return HttpResponse.json<Order>(record.order)
    },
  ),
]
