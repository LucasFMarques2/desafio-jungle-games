import { getRouteApi } from '@tanstack/react-router'
import type { CatalogSearch } from '../model/catalog-search'

const homeRoute = getRouteApi('/')

export function useCatalogSearch() {
  return homeRoute.useSearch()
}

interface UpdateOptions {
  scrollToCatalog?: boolean
}

export function useUpdateCatalogSearch() {
  const navigate = homeRoute.useNavigate()

  return (patch: Partial<CatalogSearch>, options: UpdateOptions = {}) =>
    navigate({
      search: (previous) => ({ ...previous, pagina: 1, ...patch }),
      hash: options.scrollToCatalog ? 'catalogo' : undefined,
      resetScroll: false,
    })
}
