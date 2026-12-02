import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import type { CatalogQuery } from '@/shared/api/contracts/nft'
import { fetchCatalog, fetchFeatured } from './catalog-service'

/**
 * Chaves de cache do catálogo. Cada combinação de filtros tem a sua entrada:
 * uma resposta antiga (fora de ordem) nunca sobrescreve a da consulta atual,
 * e a requisição antiga é cancelada (signal) quando sai de uso.
 */
export const catalogKeys = {
  all: ['catalog'] as const,
  lists: () => [...catalogKeys.all, 'list'] as const,
  list: (query: CatalogQuery) => [...catalogKeys.lists(), query] as const,
  featured: () => [...catalogKeys.all, 'featured'] as const,
}

export function catalogListQueryOptions(query: CatalogQuery) {
  return queryOptions({
    queryKey: catalogKeys.list(query),
    queryFn: ({ signal }) => fetchCatalog(query, signal),
    // Ao trocar filtro/página, mantém a lista anterior na tela enquanto a nova carrega
    placeholderData: keepPreviousData,
  })
}

export function featuredQueryOptions() {
  return queryOptions({
    queryKey: catalogKeys.featured(),
    queryFn: ({ signal }) => fetchFeatured(signal),
    staleTime: 5 * 60_000,
  })
}
