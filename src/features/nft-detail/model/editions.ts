import type { NftDetail, NftEdition } from '@/shared/api/contracts/nft'

/** Edição pedida na URL; se não existir, a primeira com estoque; se tudo esgotou, a primeira. */
export function resolveEdition(nft: NftDetail, requestedId: string | undefined): NftEdition {
  const requested = nft.editions.find((edition) => edition.id === requestedId)
  const firstAvailable = nft.editions.find((edition) => edition.available > 0)
  // editions tem pelo menos 1 item (garantido pelo contrato)
  return (requested ?? firstAvailable ?? nft.editions[0]) as NftEdition
}

export function isSoldOut(nft: NftDetail) {
  return nft.editions.every((edition) => edition.available === 0)
}

export function shortAddress(address: string) {
  return address.length > 12 ? `${address.slice(0, 6)}...${address.slice(-4)}` : address
}
