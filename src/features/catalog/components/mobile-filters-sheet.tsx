import { FilterIcon } from '@/shared/icons/icons'
import { Button } from '@/shared/ui/button'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/shared/ui/sheet'
import { useCatalogList } from '../hooks/use-catalog-queries'
import { useCatalogSearch } from '../hooks/use-catalog-search'
import { countActiveFilters } from '../model/catalog-filters'
import { CatalogFilters } from './catalog-filters'

/** Painel de filtros do mobile/tablet: as mudanças aplicam na hora, como na lateral do desktop. */
export function MobileFiltersSheet() {
  const search = useCatalogSearch()
  const total = useCatalogList().data?.total
  const activeCount = countActiveFilters(search)

  return (
    <Sheet>
      <SheetTrigger
        render={
          <button
            type="button"
            aria-label={activeCount > 0 ? `Filtros, ${activeCount} ativos` : 'Filtros'}
            className="relative grid size-[45px] shrink-0 place-items-center rounded-[14px] bg-[linear-gradient(135deg,#e89b55,#d28a4c)] text-ink"
          />
        }
      >
        <FilterIcon />
        {activeCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full border-2 border-ink bg-foreground text-2xs font-bold text-ink"
          >
            {activeCount}
          </span>
        )}
      </SheetTrigger>

      <SheetContent
        side="bottom"
        className="max-h-[88dvh] gap-0 rounded-t-[20px] border-border-soft bg-surface-card"
      >
        <SheetHeader className="px-5 pt-5">
          <SheetTitle className="text-lg font-bold">Filtros</SheetTitle>
          <SheetDescription className="sr-only">
            Os filtros são aplicados na hora, e o grid atualiza por trás deste painel.
          </SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4">
          <CatalogFilters showTitle={false} />
        </div>
        <SheetFooter className="border-t border-border pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <SheetClose render={<Button className="h-11 text-base font-bold" />}>
            {total === undefined
              ? 'Ver resultados'
              : `Ver ${total} ${total === 1 ? 'resultado' : 'resultados'}`}
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
