import type { NftImage } from '@/shared/api/contracts/nft'

/** Artes estáticas (promoções e blog) reaproveitam as variantes geradas em public/images/nfts. */
export type ArtworkKey = 'emerald-ape' | 'sage-nomad' | 'neon-vessel' | 'golden-beat'

const WIDTHS = [240, 360, 480, 720, 960]

export function staticArtwork(key: ArtworkKey, alt: string): NftImage {
  return {
    alt,
    variants: WIDTHS.map((width) => ({ url: `/images/nfts/${key}-${width}.webp`, width })),
  }
}
