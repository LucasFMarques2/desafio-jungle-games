import { useCatalogSearch, useUpdateCatalogSearch } from '../hooks/use-catalog-search'
import { CatalogSearchForm } from './catalog-search-form'
import { MobileFiltersSheet } from './mobile-filters-sheet'

/** Busca + botão de filtros do topo no mobile e tablet (no desktop os filtros ficam na lateral). */
export function MobileCatalogBar() {
  const search = useCatalogSearch()
  const updateSearch = useUpdateCatalogSearch()

  return (
    <div className="flex items-center gap-3 lg:hidden">
      <CatalogSearchForm
        key={search.busca ?? ''}
        defaultValue={search.busca}
        onSearch={(term) => updateSearch({ busca: term }, { scrollToCatalog: true })}
        className="min-w-0 flex-1"
      />
      <MobileFiltersSheet />
    </div>
  )
}
