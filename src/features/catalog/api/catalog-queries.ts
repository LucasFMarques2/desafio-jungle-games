import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import type { CatalogQuery } from '@/shared/api/contracts/nft'
import { fetchCatalog, fetchFeatured } from './catalog-service'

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
