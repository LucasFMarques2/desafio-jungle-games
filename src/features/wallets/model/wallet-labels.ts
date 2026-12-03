import { networkLabels } from '@/shared/api/contracts/nft'
import {
  shortWalletAddress,
  walletProviderLabels,
  walletRoleLabels,
  type Wallet,
} from '@/shared/api/contracts/wallets'

type WalletLike = Pick<Wallet, 'role' | 'provider' | 'network' | 'address' | 'ensName'>

export function walletTitle(wallet: WalletLike) {
  return `${walletRoleLabels[wallet.role]} · ${walletProviderLabels[wallet.provider]}`
}

export function walletAccount(wallet: WalletLike) {
  return wallet.ensName ?? shortWalletAddress(wallet.address)
}

export function walletNetwork(wallet: WalletLike) {
  return networkLabels[wallet.network]
}
