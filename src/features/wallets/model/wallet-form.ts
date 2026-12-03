import type { NetworkSlug } from '@/shared/api/contracts/nft'
import type { Wallet, WalletProvider } from '@/shared/api/contracts/wallets'

export type WalletField = 'nickname' | 'network' | 'provider' | 'address' | 'ensLabel'

export interface WalletValues {
  nickname: string
  network: NetworkSlug | ''
  provider: WalletProvider | ''
  address: string
  ensLabel: string
}

export function initialWalletValues(wallet: Wallet | null): WalletValues {
  return {
    nickname: wallet?.nickname ?? '',
    network: wallet?.network ?? '',
    provider: wallet?.provider ?? '',
    address: wallet?.address ?? '',
    ensLabel: wallet?.ensName?.replace(/\.eth$/, '') ?? '',
  }
}

/** Erros da API usam os nomes do contrato; o campo ENS do formulário guarda só o nome. */
export function toWalletField(key: string): WalletField | null {
  if (key === 'ensName') return 'ensLabel'
  return ['nickname', 'network', 'provider', 'address'].includes(key) ? (key as WalletField) : null
}

export const addressPlaceholder: Record<NetworkSlug, string> = {
  ethereum: 'Endereço 0x da carteira',
  polygon: 'Endereço 0x da carteira',
  solana: 'Endereço Solana (base58)',
}
