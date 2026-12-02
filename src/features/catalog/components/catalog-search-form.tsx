import { useId, type FormEvent, type Ref } from 'react'
import { SearchIcon } from '@/shared/icons/icons'
import { cn } from '@/shared/lib/utils'

interface CatalogSearchFormProps {
  /** Termo atual; o campo é reiniciado pelo `key` quando a URL muda */
  defaultValue?: string
  onSearch: (term: string | undefined) => void
  inputRef?: Ref<HTMLInputElement>
  className?: string
}

/** Campo de busca por nome/coleção (Enter busca; vazio limpa a busca). */
export function CatalogSearchForm({
  defaultValue,
  onSearch,
  inputRef,
  className,
}: CatalogSearchFormProps) {
  const inputId = useId()

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = new FormData(event.currentTarget).get('busca')
    const term = typeof value === 'string' ? value.trim() : ''
    onSearch(term || undefined)
  }

  return (
    <form role="search" onSubmit={handleSubmit} className={cn('relative', className)}>
      <label htmlFor={inputId} className="sr-only">
        Buscar NFTs
      </label>
      <SearchIcon className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-brand-secondary" />
      <input
        ref={inputRef}
        id={inputId}
        name="busca"
        type="search"
        defaultValue={defaultValue}
        maxLength={80}
        autoComplete="off"
        enterKeyHint="search"
        placeholder="Explorar coleções"
        className="h-[45px] w-full rounded-[10px] bg-surface-card pr-4 pl-12 text-sm font-bold text-foreground placeholder:text-brand-secondary"
      />
    </form>
  )
}
