import { useId } from 'react'
import type { NftEdition } from '@/shared/api/contracts/nft'
import { formatEth } from '@/shared/lib/money/eth'
import { cn } from '@/shared/lib/utils'

interface EditionPickerProps {
  editions: NftEdition[]
  selectedId: string
  onSelect: (editionId: string) => void
}

/**
 * Edições como grupo de rádio (setas do teclado trocam a opção).
 * Selo com canto reto, sem arredondamento (comentário #46). Edição esgotada fica desabilitada.
 */
export function EditionPicker({ editions, selectedId, onSelect }: EditionPickerProps) {
  const name = useId()

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-3 text-[15px] leading-4 font-bold text-foreground">Edição:</legend>
      <div className="flex flex-wrap items-center gap-1.5">
        {editions.map((edition) => {
          const soldOut = edition.available === 0
          const checked = edition.id === selectedId
          return (
            <label
              key={edition.id}
              className={cn(soldOut ? 'cursor-not-allowed' : 'cursor-pointer')}
            >
              <input
                type="radio"
                name={name}
                value={edition.id}
                checked={checked}
                disabled={soldOut}
                onChange={() => onSelect(edition.id)}
                className="peer sr-only"
              />
              <span
                className={cn(
                  'flex h-7 items-center rounded-[4px] border px-2 text-sm leading-4 uppercase transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring',
                  checked
                    ? 'border-primary font-medium text-text-accent'
                    : 'border-border-soft text-text-secondary hover:border-brand-secondary',
                  soldOut && 'line-through opacity-50 hover:border-border-soft',
                )}
              >
                {edition.label}
              </span>
              <span className="sr-only">
                , {formatEth(edition.priceEth)},{' '}
                {soldOut ? 'esgotada' : `${edition.available} disponíveis`}
              </span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
