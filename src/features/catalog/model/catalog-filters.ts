import { selectedCollections, selectedNetworks, type CatalogSearch } from './catalog-search'

/** Quantos filtros da lateral estão ativos (faixa de preço conta como um). */
export function countActiveFilters(search: CatalogSearch): number {
  const hasPrice = search.precoMin !== undefined || search.precoMax !== undefined
  return selectedCollections(search).length + selectedNetworks(search).length + (hasPrice ? 1 : 0)
}

/** Patch que remove todos os filtros da lateral (busca, aba e ordem continuam). */
export const clearedFilters = {
  colecoes: undefined,
  redes: undefined,
  precoMin: undefined,
  precoMax: undefined,
} satisfies Partial<CatalogSearch>
