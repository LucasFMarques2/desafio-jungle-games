import {
  collectionLabels,
  collectionSlugs,
  networkLabels,
  networkSlugs,
} from '@/shared/api/contracts/nft'
import { cn } from '@/shared/lib/utils'
import { useCatalogList } from '../hooks/use-catalog-queries'
import { useCatalogSearch, useUpdateCatalogSearch } from '../hooks/use-catalog-search'
import { clearedFilters, countActiveFilters } from '../model/catalog-filters'
import { selectedCollections, selectedNetworks, serializeList } from '../model/catalog-search'
import { FilterCheckboxGroup } from './filter-checkbox-group'
import { PriceRangeFilter } from './price-range-filter'

interface CatalogFiltersProps {
  className?: string
  /** O título "Filtros" some quando o painel já tem o seu (sheet do mobile) */
  showTitle?: boolean
}

/** Filtros do catálogo. Usado na lateral (desktop) e no painel de filtros (mobile/tablet). */
export function CatalogFilters({ className, showTitle = true }: CatalogFiltersProps) {
  const search = useCatalogSearch()
  const updateSearch = useUpdateCatalogSearch()
  const facets = useCatalogList().data?.facets
  const activeCount = countActiveFilters(search)

  return (
    <div className={cn('flex flex-col gap-10', className)}>
      {(showTitle || activeCount > 0) && (
        <div className="flex min-h-6 items-center justify-between gap-4">
          {showTitle && <h2 className="text-lg font-bold text-foreground">Filtros</h2>}
          {activeCount > 0 && (
            <button
              type="button"
              onClick={() => updateSearch(clearedFilters)}
              className="ml-auto rounded-sm text-sm font-medium text-text-accent underline-offset-4 hover:underline"
            >
              Limpar filtros ({activeCount})
            </button>
          )}
        </div>
      )}

      <FilterCheckboxGroup
        legend="Coleções"
        options={collectionSlugs.map((slug) => ({
          value: slug,
          label: collectionLabels[slug],
          count: facets?.collections[slug],
        }))}
        selected={selectedCollections(search)}
        onChange={(values) => updateSearch({ colecoes: serializeList(values) })}
      />

      <FilterCheckboxGroup
        legend="Redes"
        options={networkSlugs.map((slug) => ({
          value: slug,
          label: networkLabels[slug],
          count: facets?.networks[slug],
        }))}
        selected={selectedNetworks(search)}
        onChange={(values) => updateSearch({ redes: serializeList(values) })}
      />

      <PriceRangeFilter
        key={[
          search.precoMin,
          search.precoMax,
          facets?.priceRange.min,
          facets?.priceRange.max,
        ].join('|')}
        bounds={facets?.priceRange}
        min={search.precoMin}
        max={search.precoMax}
        onApply={(min, max) => updateSearch({ precoMin: min, precoMax: max })}
      />
    </div>
  )
}
