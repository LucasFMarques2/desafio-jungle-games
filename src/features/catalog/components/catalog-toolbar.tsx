import { Link } from '@tanstack/react-router'
import { useId } from 'react'
import { catalogSorts, catalogTabs } from '@/shared/api/contracts/nft'
import { ChevronDownIcon } from '@/shared/icons/icons'
import { cn } from '@/shared/lib/utils'
import { useCatalogSearch, useUpdateCatalogSearch } from '../hooks/use-catalog-search'
import { catalogSortLabels, catalogTabLabels } from '../model/catalog-labels'

/** Abas (Todos / Novos / Em alta) e ordenação do catálogo. Tudo fica na URL. */
export function CatalogToolbar() {
  const search = useCatalogSearch()
  const updateSearch = useUpdateCatalogSearch()
  const sortId = useId()

  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
      {/* Links (e não role="tab"): cada aba é uma URL própria, que pode ser compartilhada */}
      <nav aria-label="Listas do catálogo" className="-mx-3 overflow-x-auto px-3 md:mx-0 md:px-0">
        <ul className="flex gap-6 md:gap-8">
          {catalogTabs.map((tab) => {
            const active = search.aba === tab
            return (
              <li key={tab}>
                <Link
                  from="/"
                  to="/"
                  search={(previous) => ({ ...previous, aba: tab, pagina: 1 })}
                  resetScroll={false}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative block rounded-sm pb-2 text-sm whitespace-nowrap md:text-[15px]',
                    active
                      ? 'font-bold text-text-accent after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full after:bg-primary'
                      : 'font-medium text-foreground hover:text-text-accent',
                  )}
                >
                  {catalogTabLabels[tab]}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      {/* Rótulo e valor com a mesma tipografia (comentário #37) */}
      <div className="flex items-center gap-2 text-sm md:text-[15px]">
        <label htmlFor={sortId} className="whitespace-nowrap text-text-secondary">
          Ordenar por:
        </label>
        <div className="relative">
          <select
            id={sortId}
            value={search.ordem}
            onChange={(event) => {
              const sort = catalogSorts.find((option) => option === event.target.value)
              if (sort) updateSearch({ ordem: sort })
            }}
            className="cursor-pointer appearance-none rounded-sm bg-transparent py-1 pr-6 font-medium text-foreground"
          >
            {catalogSorts.map((sort) => (
              <option key={sort} value={sort} className="bg-surface-card text-foreground">
                {catalogSortLabels[sort]}
              </option>
            ))}
          </select>
          <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-1 -translate-y-1/2 text-foreground" />
        </div>
      </div>
    </div>
  )
}
