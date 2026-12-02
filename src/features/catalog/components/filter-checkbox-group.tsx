import { CheckIcon } from 'lucide-react'
import { cn } from '@/shared/lib/utils'

export interface FilterOption<T extends string> {
  value: T
  label: string
  /** Quantos NFTs a opção teria com os outros filtros aplicados (undefined enquanto carrega) */
  count?: number
}

interface FilterCheckboxGroupProps<T extends string> {
  legend: string
  options: FilterOption<T>[]
  selected: readonly T[]
  onChange: (values: T[]) => void
}

/** Grupo de checkboxes da lateral (Coleções, Redes) com o visual do Figma. */
export function FilterCheckboxGroup<T extends string>({
  legend,
  options,
  selected,
  onChange,
}: FilterCheckboxGroupProps<T>) {
  const selectedSet = new Set<string>(selected)

  function toggle(value: T, checked: boolean) {
    const next = new Set<string>(selected)
    if (checked) next.add(value)
    else next.delete(value)
    // Mantém a ordem das opções: a URL (e a chave do cache) não depende da ordem dos cliques
    onChange(options.filter((option) => next.has(option.value)).map((option) => option.value))
  }

  return (
    <fieldset className="flex min-w-0 flex-col">
      <legend className="mb-3 text-lg leading-6 font-bold text-foreground">{legend}</legend>
      <ul className="flex flex-col">
        {options.map((option) => {
          const checked = selectedSet.has(option.value)
          const empty = option.count === 0 && !checked
          return (
            <li key={option.value}>
              <label
                className={cn(
                  'flex cursor-pointer items-center gap-3 rounded-md px-3 text-[15px] leading-10 transition-colors hover:bg-surface-dark',
                  checked
                    ? 'text-text-accent'
                    : empty
                      ? 'text-muted-foreground'
                      : 'text-foreground',
                )}
              >
                <span className="relative grid size-[18px] shrink-0 place-items-center">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(event) => toggle(option.value, event.target.checked)}
                    className="peer size-[18px] cursor-pointer appearance-none rounded-[4px] border-[1.5px] border-border-soft bg-ink transition-colors checked:border-primary checked:bg-primary"
                  />
                  <CheckIcon
                    aria-hidden="true"
                    strokeWidth={3}
                    className="pointer-events-none absolute size-3 text-ink opacity-0 peer-checked:opacity-100"
                  />
                </span>
                <span className="min-w-0 flex-1 truncate">{option.label}</span>
                <span aria-hidden="true" className="font-bold tabular-nums">
                  {option.count ?? '–'}
                </span>
                {option.count !== undefined && (
                  <span className="sr-only">
                    , {option.count} {option.count === 1 ? 'NFT' : 'NFTs'}
                  </span>
                )}
              </label>
            </li>
          )
        })}
      </ul>
    </fieldset>
  )
}
