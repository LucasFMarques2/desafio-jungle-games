import { http, HttpResponse, type DefaultBodyType, type PathParams } from 'msw'
import { walletBodySchema, type Wallet, type WalletSession } from '@/shared/api/contracts/wallets'
import type { ApiErrorBody } from '@/shared/api/errors'
import { authenticate } from '../auth/sessions'
import { getMockConfig } from '../config'
import { getDb, updateDb } from '../db/store'
import type { MockWallet } from '../fixtures/wallets'
import { apiError } from './responses'

type Body<T> = T | ApiErrorBody

const SESSION_REQUIRED = 'Entre na sua conta para usar suas carteiras.'

export function toPublicWallet(wallet: MockWallet): Wallet {
  return {
    id: wallet.id,
    role: wallet.role,
    provider: wallet.provider,
    network: wallet.network,
    address: wallet.address,
    ensName: wallet.ensName,
    nickname: wallet.nickname ?? null,
    createdAt: wallet.createdAt,
  }
}

function listFor(userId: string) {
  // Principal sempre antes da reserva
  return getDb()
    .wallets.filter((wallet) => wallet.userId === userId)
    .sort((a, b) => (a.role === b.role ? 0 : a.role === 'primary' ? -1 : 1))
    .map(toPublicWallet)
}

function fieldErrors(issues: Array<{ path: PropertyKey[]; message: string }>) {
  return Object.fromEntries(issues.map((issue) => [issue.path.join('.') || 'body', issue.message]))
}

async function readJson(request: Request) {
  return request.json().catch(() => null)
}

/** Principal e secundária precisam ser contas diferentes (mesma rede + mesmo endereço = 409). */
function sameAccount(userId: string, exceptId: string | null, network: string, address: string) {
  const taken = getDb().wallets.some(
    (item) =>
      item.userId === userId &&
      item.id !== exceptId &&
      item.network === network &&
      item.address.toLowerCase() === address.toLowerCase(),
  )
  return taken
    ? apiError('conflict', 'Esta carteira já está cadastrada.', {
        address: 'A carteira secundária precisa ser diferente da principal.',
      })
    : null
}

/**
 * Carteiras cadastradas (uma principal e uma reserva por conta) e a conexão simulada.
 * Conectar = a "extensão" aprova; no cenário wallet-rejected o usuário recusa (403).
 */
export const walletHandlers = [
  http.get<PathParams, DefaultBodyType, Body<{ wallets: Wallet[] }>>(
    '/api/wallets',
    ({ request }) => {
      const auth = authenticate(request)
      if (auth.kind !== 'user') return apiError('session_invalid', SESSION_REQUIRED)
      return HttpResponse.json({ wallets: listFor(auth.user.id) })
    },
  ),

  http.post<PathParams, DefaultBodyType, Body<Wallet>>('/api/wallets', async ({ request }) => {
    const auth = authenticate(request)
    if (auth.kind !== 'user') return apiError('session_invalid', SESSION_REQUIRED)
    const parsed = walletBodySchema.safeParse(await readJson(request))
    if (!parsed.success) {
      return apiError(
        'validation_error',
        'Confira os dados da carteira.',
        fieldErrors(parsed.error.issues),
      )
    }
    const { role, provider, network, address, ensName, nickname } = parsed.data
    if (getDb().wallets.some((item) => item.userId === auth.user.id && item.role === role)) {
      return apiError('conflict', 'Você já tem uma carteira com esse papel. Edite a existente.')
    }
    const duplicate = sameAccount(auth.user.id, null, network, address)
    if (duplicate) return duplicate
    const wallet = updateDb((db) => {
      const created: MockWallet = {
        id: `w-${crypto.randomUUID()}`,
        userId: auth.user.id,
        role,
        provider,
        network,
        address,
        ensName: ensName ?? null,
        nickname: nickname ?? null,
        createdAt: new Date().toISOString(),
      }
      db.wallets.push(created)
      return created
    })
    return HttpResponse.json<Wallet>(toPublicWallet(wallet), { status: 201 })
  }),

  http.patch<{ walletId: string }, DefaultBodyType, Body<Wallet>>(
    '/api/wallets/:walletId',
    async ({ request, params }) => {
      const auth = authenticate(request)
      if (auth.kind !== 'user') return apiError('session_invalid', SESSION_REQUIRED)
      const parsed = walletBodySchema.safeParse(await readJson(request))
      if (!parsed.success) {
        return apiError(
          'validation_error',
          'Confira os dados da carteira.',
          fieldErrors(parsed.error.issues),
        )
      }
      const db = getDb()
      // Carteira de outra conta responde como inexistente
      const wallet = db.wallets.find(
        (item) => item.id === params.walletId && item.userId === auth.user.id,
      )
      if (!wallet) return apiError('not_found', 'Carteira não encontrada.')
      const { role, provider, network, address, ensName, nickname } = parsed.data
      const duplicate = sameAccount(auth.user.id, wallet.id, network, address)
      if (duplicate) return duplicate
      if (
        role !== wallet.role &&
        db.wallets.some((item) => item.userId === auth.user.id && item.role === role)
      ) {
        return apiError('conflict', 'Você já tem uma carteira com esse papel.')
      }
      const updated = updateDb((draft) => {
        const target = draft.wallets.find((item) => item.id === wallet.id)!
        const changedAccount = target.address !== address || target.network !== network
        Object.assign(target, {
          role,
          provider,
          network,
          address,
          ensName: ensName ?? null,
          nickname: nickname ?? null,
        })
        // Trocar endereço ou rede derruba a conexão: é outra conta na carteira
        if (changedAccount) {
          draft.walletSessions = draft.walletSessions.filter((item) => item.walletId !== target.id)
        }
        return target
      })
      return HttpResponse.json<Wallet>(toPublicWallet(updated))
    },
  ),

  http.post<PathParams, DefaultBodyType, Body<WalletSession>>(
    '/api/wallet-sessions',
    async ({ request }) => {
      const auth = authenticate(request)
      if (auth.kind !== 'user') return apiError('session_invalid', SESSION_REQUIRED)
      const body = (await readJson(request)) as { walletId?: unknown } | null
      const walletId = typeof body?.walletId === 'string' ? body.walletId : ''
      const wallet = getDb().wallets.find(
        (item) => item.id === walletId && item.userId === auth.user.id,
      )
      if (!wallet) return apiError('not_found', 'Carteira não encontrada.')

      if (getMockConfig().scenario === 'wallet-rejected') {
        return apiError(
          'forbidden',
          'A conexão foi recusada na carteira. Tente de novo ou escolha outra.',
        )
      }

      const session = updateDb((db) => {
        // Uma conexão por carteira: reconectar substitui a anterior
        db.walletSessions = db.walletSessions.filter((item) => item.walletId !== wallet.id)
        const created = {
          id: `ws-${crypto.randomUUID()}`,
          walletId: wallet.id,
          userId: auth.user.id,
          connectedAt: new Date().toISOString(),
        }
        db.walletSessions.push(created)
        return created
      })
      return HttpResponse.json<WalletSession>(
        { id: session.id, walletId: session.walletId, connectedAt: session.connectedAt },
        { status: 201 },
      )
    },
  ),

  http.delete<{ sessionId: string }>('/api/wallet-sessions/:sessionId', ({ request, params }) => {
    const auth = authenticate(request)
    if (auth.kind !== 'user') return apiError('session_invalid', SESSION_REQUIRED)
    // Idempotente: desconectar o que já está desconectado não é erro
    updateDb((db) => {
      db.walletSessions = db.walletSessions.filter(
        (item) => !(item.id === params.sessionId && item.userId === auth.user.id),
      )
    })
    return new HttpResponse(null, { status: 204 })
  }),
]
