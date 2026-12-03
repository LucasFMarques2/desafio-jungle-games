import type { WalletProvider, WalletRole } from '@/shared/api/contracts/wallets'
import type { NetworkSlug } from '@/shared/api/contracts/nft'

/** Carteira cadastrada por um usuário (endereços fictícios). */
export interface MockWallet {
  id: string
  userId: string
  role: WalletRole
  provider: WalletProvider
  network: NetworkSlug
  address: string
  ensName: string | null
  /** Ausente em dados antigos = null */
  nickname?: string | null
  createdAt: string
}

export function createWalletFixtures(): MockWallet[] {
  return [
    {
      id: 'w-demo-principal',
      userId: 'u-demo',
      role: 'primary',
      provider: 'metamask',
      network: 'ethereum',
      address: '0xA91F3c5D7e2B4a6F8c1D9e0B2a4C6e8F1a3BE82C',
      ensName: 'colecionador.eth',
      nickname: 'Cofre principal',
      createdAt: '2026-10-01T12:05:00.000Z',
    },
    {
      id: 'w-demo-reserva',
      userId: 'u-demo',
      role: 'secondary',
      provider: 'coinbase',
      network: 'polygon',
      address: '0x5c2E8f1A3b7D9e4C6a0F2b8D1e3A5c7F9b4d17A0',
      ensName: null,
      createdAt: '2026-10-03T09:30:00.000Z',
    },
    {
      id: 'w-ana-principal',
      userId: 'u-ana',
      role: 'primary',
      provider: 'walletconnect',
      network: 'ethereum',
      address: '0xB37d4E9a1C6f2B8e5D0a3F7c9E1b4A6d8C2f50D9',
      ensName: null,
      createdAt: '2026-10-15T12:10:00.000Z',
    },
  ]
}
