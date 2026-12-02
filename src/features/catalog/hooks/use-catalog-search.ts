import { getRouteApi } from '@tanstack/react-router'
import type { CatalogSearch } from '../model/catalog-search'

const homeRoute = getRouteApi('/')

/** Estado do catálogo lido da URL (já validado pela rota). */
export function useCatalogSearch() {
  return homeRoute.useSearch()
}

interface UpdateOptions {
  /** Rola até o catálogo depois de navegar (ex.: busca feita lá no topo) */
  scrollToCatalog?: boolean
}

/**
 * Atualiza filtros, busca, aba ou ordem mantendo o resto da URL.
 * Toda mudança volta para a página 1, cria uma entrada no histórico (voltar desfaz o filtro)
 * e não joga a página para o topo.
 */
export function useUpdateCatalogSearch() {
  const navigate = homeRoute.useNavigate()

  return (patch: Partial<CatalogSearch>, options: UpdateOptions = {}) =>
    navigate({
      search: (previous) => ({ ...previous, pagina: 1, ...patch }),
      hash: options.scrollToCatalog ? 'catalogo' : undefined,
      resetScroll: false,
    })
}
