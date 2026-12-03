import { selectedCollections, selectedNetworks, type CatalogSearch } from './catalog-search'

export function countActiveFilters(search: CatalogSearch): number {
  const hasPrice = search.precoMin !== undefined || search.precoMax !== undefined
  return selectedCollections(search).length + selectedNetworks(search).length + (hasPrice ? 1 : 0)
}

export const clearedFilters = {
  colecoes: undefined,
  redes: undefined,
  precoMin: undefined,
  precoMax: undefined,
} satisfies Partial<CatalogSearch>
