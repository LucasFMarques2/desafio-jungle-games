import {
  walletListSchema,
  walletSchema,
  walletSessionSchema,
  type Wallet,
  type WalletBody,
  type WalletSession,
} from '@/shared/api/contracts/wallets'
import { parseResponse } from '@/shared/api/parse-response'
import { apiClient } from '@/shared/lib/http/api-client'

export async function fetchWallets(signal?: AbortSignal): Promise<Wallet[]> {
  const { data } = await apiClient.get('/wallets', { signal })
  return parseResponse(walletListSchema, data).wallets
}

export async function createWallet(body: WalletBody): Promise<Wallet> {
  const { data } = await apiClient.post('/wallets', body)
  return parseResponse(walletSchema, data)
}

export async function updateWallet(walletId: string, body: WalletBody): Promise<Wallet> {
  const { data } = await apiClient.patch(`/wallets/${encodeURIComponent(walletId)}`, body)
  return parseResponse(walletSchema, data)
}

/** Conexão simulada: a "carteira" aprova ou recusa (403 forbidden). */
export async function connectWallet(walletId: string): Promise<WalletSession> {
  const { data } = await apiClient.post('/wallet-sessions', { walletId })
  return parseResponse(walletSessionSchema, data)
}

export async function disconnectWallet(sessionId: string): Promise<void> {
  await apiClient.delete(`/wallet-sessions/${encodeURIComponent(sessionId)}`)
}
