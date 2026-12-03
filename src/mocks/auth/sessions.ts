import type { User } from '@/shared/api/contracts/auth'
import { getDb, updateDb, type MockDb, type MockSession } from '../db/store'
import type { MockUser } from '../fixtures/users'

/** Sessão expira após 30 min sem uso (cada requisição autenticada renova). */
export const SESSION_TTL_MS = 30 * 60 * 1000

export const GUEST_ID_HEADER = 'X-Guest-Id'

export function toPublicUser(user: MockUser): User {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
    createdAt: user.createdAt,
  }
}

export function createSession(userId: string): MockSession {
  const session = { token: crypto.randomUUID(), userId, expiresAt: Date.now() + SESSION_TTL_MS }
  updateDb((db) => {
    // Aproveita para limpar sessões vencidas
    db.sessions = db.sessions.filter((item) => item.expiresAt > Date.now())
    db.sessions.push(session)
  })
  return session
}

function bearerToken(request: Request) {
  const header = request.headers.get('Authorization') ?? ''
  return header.startsWith('Bearer ') ? header.slice(7).trim() : null
}

export type AuthState =
  | { kind: 'anonymous' }
  | { kind: 'expired' }
  | { kind: 'user'; user: MockUser; session: MockSession }

/**
 * Quem está fazendo a requisição. Token desconhecido ou vencido = "expired":
 * rotas privadas respondem 401 session_invalid e o app trata como sessão expirada.
 */
export function authenticate(request: Request): AuthState {
  const token = bearerToken(request)
  if (!token) return { kind: 'anonymous' }

  const db = getDb()
  const session = db.sessions.find((item) => item.token === token)
  const user = session && db.users.find((item) => item.id === session.userId)
  if (!session || !user || session.expiresAt <= Date.now()) return { kind: 'expired' }

  updateDb(() => {
    session.expiresAt = Date.now() + SESSION_TTL_MS
  })
  return { kind: 'user', user, session }
}

export function endSession(token: string) {
  updateDb((db) => {
    db.sessions = db.sessions.filter((item) => item.token !== token)
  })
}

/** Controle do painel e dos testes: vence todas as sessões agora. */
export function expireAllSessions() {
  updateDb((db) => {
    db.sessions.forEach((session) => {
      session.expiresAt = 0
    })
  })
}

/** Dono do carrinho: o usuário logado ou o visitante identificado pelo header X-Guest-Id. */
export function cartOwner(request: Request, auth: AuthState) {
  if (auth.kind === 'user') return `user:${auth.user.id}`
  const guestId = request.headers.get(GUEST_ID_HEADER)?.slice(0, 64) || 'anonimo'
  return `guest:${guestId}`
}

/**
 * Ao entrar: os itens do visitante vão para o carrinho da conta (somando na mesma edição,
 * sem passar do estoque) e o carrinho do visitante é apagado.
 */
export function mergeGuestCart(db: MockDb, guestOwner: string, userId: string) {
  const guestLines = db.carts[guestOwner] ?? []
  if (guestLines.length === 0) return
  const userOwner = `user:${userId}`
  const userLines = (db.carts[userOwner] ??= [])

  for (const guestLine of guestLines) {
    const edition = db.nfts
      .find((nft) => nft.id === guestLine.nftId)
      ?.editions.find((item) => item.id === guestLine.editionId)
    if (!edition || edition.available === 0) continue
    const existing = userLines.find((line) => line.id === guestLine.id)
    if (existing)
      existing.quantity = Math.min(existing.quantity + guestLine.quantity, edition.available)
    else userLines.push({ ...guestLine, quantity: Math.min(guestLine.quantity, edition.available) })
  }
  delete db.carts[guestOwner]

  // O cupom do visitante vale para a conta, se ela ainda não tiver um
  const guestCoupon = db.cartCoupons[guestOwner]
  if (guestCoupon && !db.cartCoupons[userOwner]) db.cartCoupons[userOwner] = guestCoupon
  delete db.cartCoupons[guestOwner]
}
