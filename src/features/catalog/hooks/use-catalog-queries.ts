import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { catalogListQueryOptions, featuredQueryOptions } from '../api/catalog-queries'
import { toCatalogQuery } from '../model/catalog-search'
import { useCatalogSearch } from './use-catalog-search'

export function useCatalogList() {
  const search = useCatalogSearch()
  const query = useMemo(() => toCatalogQuery(search), [search])
  return useQuery(catalogListQueryOptions(query))
}

export function useFeatured() {
  return useQuery(featuredQueryOptions())
}
