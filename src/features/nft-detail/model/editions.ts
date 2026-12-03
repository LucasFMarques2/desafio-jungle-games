import type { NftDetail, NftEdition } from '@/shared/api/contracts/nft'

export function resolveEdition(nft: NftDetail, requestedId: string | undefined): NftEdition {
  const requested = nft.editions.find((edition) => edition.id === requestedId)
  const firstAvailable = nft.editions.find((edition) => edition.available > 0)
  return (requested ?? firstAvailable ?? nft.editions[0]) as NftEdition
}

export function isSoldOut(nft: NftDetail) {
  return nft.editions.every((edition) => edition.available === 0)
}

export function shortAddress(address: string) {
  return address.length > 12 ? `${address.slice(0, 6)}...${address.slice(-4)}` : address
}
