import type { NetworkSlug } from '@/shared/api/contracts/nft'

const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']

/** Formato do Figma: "29 Jul, 2026" (no fuso de quem vê). */
export function formatOrderDate(iso: string) {
  const date = new Date(iso)
  const day = String(date.getDate()).padStart(2, '0')
  return `${day} ${MONTHS[date.getMonth()]}, ${date.getFullYear()}`
}

/** Hash curto para o recibo: 0xA91F…E82C */
export function shortHash(hash: string) {
  return hash.length > 14 ? `${hash.slice(0, 6)}…${hash.slice(-4)}` : hash
}

export const explorerNames: Record<NetworkSlug, string> = {
  ethereum: 'Etherscan',
  polygon: 'Polygonscan',
  solana: 'Solscan',
}
