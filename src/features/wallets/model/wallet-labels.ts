import { networkLabels } from '@/shared/api/contracts/nft'
import {
  shortWalletAddress,
  walletProviderLabels,
  walletRoleLabels,
  type Wallet,
} from '@/shared/api/contracts/wallets'

type WalletLike = Pick<Wallet, 'role' | 'provider' | 'network' | 'address' | 'ensName'>

/** "Principal · MetaMask" */
export function walletTitle(wallet: WalletLike) {
  return `${walletRoleLabels[wallet.role]} · ${walletProviderLabels[wallet.provider]}`
}

/** Nome ENS quando existe; senão o endereço curto (0xA91F…E82C) */
export function walletAccount(wallet: WalletLike) {
  return wallet.ensName ?? shortWalletAddress(wallet.address)
}

export function walletNetwork(wallet: WalletLike) {
  return networkLabels[wallet.network]
}
