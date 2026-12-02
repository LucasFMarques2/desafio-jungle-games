import { useNavigate, useSearch } from '@tanstack/react-router'
import { useRef, useState } from 'react'
import { SearchIcon } from '@/shared/icons/icons'
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/shared/ui/sheet'
import { catalogSearchDefaults } from '../model/catalog-search'
import { CatalogSearchForm } from './catalog-search-form'

/** Lupa do header (tablet/desktop): abre a busca e leva para o catálogo com o resultado. */
export function HeaderSearch() {
  const [open, setOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()
  // Em qualquer rota: na Início traz o termo atual, nas outras vem vazio
  const currentTerm = useSearch({ strict: false, select: (search) => search.busca })

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <button
            type="button"
            aria-label="Buscar NFTs"
            className="rounded-sm p-0.5 text-foreground transition-colors hover:text-text-accent"
          />
        }
      >
        <SearchIcon />
      </SheetTrigger>
      <SheetContent
        side="top"
        initialFocus={inputRef}
        className="border-border-soft bg-surface-card px-6 pt-8 pb-10"
      >
        <div className="mx-auto flex w-full max-w-[720px] flex-col gap-4">
          <SheetTitle className="text-lg font-bold">Buscar NFTs</SheetTitle>
          <SheetDescription className="text-sm text-text-secondary">
            Procure pelo nome do NFT. Pressione Enter para ver os resultados.
          </SheetDescription>
          <CatalogSearchForm
            inputRef={inputRef}
            defaultValue={currentTerm}
            onSearch={(term) => {
              setOpen(false)
              void navigate({
                to: '/',
                search: { ...catalogSearchDefaults, busca: term },
                hash: 'catalogo',
              })
            }}
            className="[&_input]:bg-ink"
          />
        </div>
      </SheetContent>
    </Sheet>
  )
}
