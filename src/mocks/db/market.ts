import { updateDb } from './store'

export interface MarketPatch {
  /** Sem editionId, vale para a primeira edição (a do preço exibido no catálogo) */
  editionId?: string
  priceEth?: string
  available?: number
}

/**
 * Muda preço e/ou estoque de um NFT como o "mercado" faria.
 * Mantém o resumo do catálogo coerente (preço da primeira edição, soma do estoque) e sobe a versão,
 * que o tempo real (etapa 9) usa para ignorar eventos antigos.
 */
export function updateNftMarket(nftId: string, patch: MarketPatch) {
  return updateDb((db) => {
    const nft = db.nfts.find((item) => item.id === nftId)
    if (!nft) return null
    const edition = patch.editionId
      ? nft.editions.find((item) => item.id === patch.editionId)
      : nft.editions[0]
    if (!edition) return null

    if (patch.priceEth !== undefined) edition.priceEth = patch.priceEth
    if (patch.available !== undefined) edition.available = Math.max(0, Math.floor(patch.available))

    const first = nft.editions[0]
    if (first && patch.priceEth !== undefined && edition === first) {
      nft.previousPriceEth = nft.priceEth
      nft.priceEth = first.priceEth
    }
    nft.available = nft.editions.reduce((total, item) => total + item.available, 0)
    nft.version += 1
    return { nftId, editionId: edition.id, version: nft.version }
  })
}
