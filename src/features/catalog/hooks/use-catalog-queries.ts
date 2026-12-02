import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { catalogListQueryOptions, featuredQueryOptions } from '../api/catalog-queries'
import { toCatalogQuery } from '../model/catalog-search'
import { useCatalogSearch } from './use-catalog-search'

/** Lista do catálogo para os filtros atuais da URL (grid, contadores e paginação usam a mesma). */
export function useCatalogList() {
  const search = useCatalogSearch()
  const query = useMemo(() => toCatalogQuery(search), [search])
  return useQuery(catalogListQueryOptions(query))
}

/** Destaques do topo (carrossel) e o card "NFT em destaque" da lateral. */
export function useFeatured() {
  return useQuery(featuredQueryOptions())
}
