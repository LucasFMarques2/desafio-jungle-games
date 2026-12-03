import { z } from 'zod'
import { networkSlugs } from './nft'

/**
 * Carteiras cadastradas (principal e secundária). Usadas no pagamento e editadas na tela Carteiras.
 *   GET   /api/wallets
 *   POST  /api/wallets              cadastra (uma por papel: principal ou secundária)
 *   PATCH /api/wallets/:id          atualiza
 *   POST  /api/wallet-sessions      "conecta" a carteira (simulação; pode ser recusada)
 *   DELETE /api/wallet-sessions/:id desconecta
 */
export const walletProviders = ['metamask', 'walletconnect', 'coinbase'] as const
export type WalletProvider = (typeof walletProviders)[number]

export const walletProviderLabels: Record<WalletProvider, string> = {
  metamask: 'MetaMask',
  walletconnect: 'WalletConnect',
  coinbase: 'Coinbase Wallet',
}

export const walletRoles = ['primary', 'secondary'] as const
export type WalletRole = (typeof walletRoles)[number]

export const walletRoleLabels: Record<WalletRole, string> = {
  primary: 'Principal',
  secondary: 'Reserva',
}

const EVM_ADDRESS = /^0x[a-fA-F0-9]{40}$/
const SOLANA_ADDRESS = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/
const ENS_NAME = /^[a-z0-9-]{3,}\.eth$/

export const walletSchema = z.object({
  id: z.string(),
  role: z.enum(walletRoles),
  provider: z.enum(walletProviders),
  network: z.enum(networkSlugs),
  address: z.string(),
  ensName: z.string().nullable(),
  /** Apelido opcional ("Cofre principal") */
  nickname: z.string().nullable(),
  createdAt: z.iso.datetime(),
})
export type Wallet = z.infer<typeof walletSchema>

export const walletListSchema = z.object({ wallets: z.array(walletSchema) })

/** Corpo de cadastro/edição. O formato do endereço depende da rede. */
export const walletBodySchema = z
  .object({
    role: z.enum(walletRoles),
    provider: z.enum(walletProviders, { error: 'Escolha o tipo de carteira.' }),
    network: z.enum(networkSlugs, { error: 'Escolha a rede.' }),
    address: z.string().trim().min(1, 'Digite o endereço da carteira.'),
    ensName: z
      .string()
      .trim()
      .toLowerCase()
      .optional()
      .transform((value) => (value ? value : undefined)),
    nickname: z
      .string()
      .trim()
      .max(32, 'Use no máximo 32 caracteres.')
      .optional()
      .transform((value) => (value ? value : undefined)),
  })
  .superRefine((value, context) => {
    const valid =
      value.network === 'solana'
        ? SOLANA_ADDRESS.test(value.address)
        : EVM_ADDRESS.test(value.address)
    if (!valid) {
      context.addIssue({
        code: 'custom',
        path: ['address'],
        message:
          value.network === 'solana'
            ? 'Endereço Solana inválido (32 a 44 caracteres base58).'
            : 'Endereço inválido: use 0x seguido de 40 caracteres hexadecimais.',
      })
    }
    if (value.ensName !== undefined) {
      if (value.network !== 'ethereum') {
        context.addIssue({
          code: 'custom',
          path: ['ensName'],
          message: 'Nomes ENS só existem na Ethereum.',
        })
      } else if (!ENS_NAME.test(value.ensName)) {
        context.addIssue({
          code: 'custom',
          path: ['ensName'],
          message: 'Use um nome como colecionador.eth.',
        })
      }
    }
  })
export type WalletBody = z.input<typeof walletBodySchema>

export const walletSessionSchema = z.object({
  id: z.string(),
  walletId: z.string(),
  connectedAt: z.iso.datetime(),
})
export type WalletSession = z.infer<typeof walletSessionSchema>

/** Endereço curto para exibição: 0xA91F…E82C */
export function shortWalletAddress(address: string) {
  return address.length > 12 ? `${address.slice(0, 6)}…${address.slice(-4)}` : address
}
