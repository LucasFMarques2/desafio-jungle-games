import type {
  CatalogResponse,
  FeaturedResponse,
  NftDetail,
  NftSummary,
} from '@/shared/api/contracts/nft'
import type { NftUpdatedEvent } from '@/shared/api/contracts/realtime'

/**
 * Aplica o evento a um NFT do cache só se for mais novo (versão maior).
 * Evento atrasado ou repetido com versão antiga nunca desfaz um dado mais recente.
 */
export function applyToSummary<T extends NftSummary>(nft: T, event: NftUpdatedEvent): T {
  if (nft.id !== event.nftId || event.version <= nft.version) return nft
  return {
    ...nft,
    priceEth: event.priceEth,
    previousPriceEth: event.previousPriceEth,
    available: event.available,
    version: event.version,
  }
}

export function applyToDetail(detail: NftDetail, event: NftUpdatedEvent): NftDetail {
  if (detail.id !== event.nftId || event.version <= detail.version) return detail
  const editions = new Map(event.editions.map((edition) => [edition.id, edition]))
  return {
    ...applyToSummary(detail, event),
    editions: detail.editions.map((edition) => {
      const next = editions.get(edition.id)
      return next ? { ...edition, priceEth: next.priceEth, available: next.available } : edition
    }),
  }
}

export function applyToCatalog(page: CatalogResponse, event: NftUpdatedEvent): CatalogResponse {
  if (!page.items.some((item) => item.id === event.nftId)) return page
  return { ...page, items: page.items.map((item) => applyToSummary(item, event)) }
}

export function applyToFeatured(
  featured: FeaturedResponse,
  event: NftUpdatedEvent,
): FeaturedResponse {
  return {
    hero: featured.hero.map((item) => applyToSummary(item, event)),
    spotlight: applyToSummary(featured.spotlight, event),
  }
}
