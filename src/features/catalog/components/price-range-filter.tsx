import { Slider } from '@base-ui/react/slider'
import { useId, useState, type FormEvent } from 'react'
import { cn } from '@/shared/lib/utils'
import {
  PRICE_STEP,
  ceilPrice,
  floorPrice,
  formatPriceInput,
  parsePriceInput,
} from '../lib/price-input'

interface PriceRangeFilterProps {
  /** Limites de preço do catálogo (escala do slider); undefined enquanto carrega */
  bounds?: { min: string; max: string }
  /** Valores aplicados hoje (vindos da URL) */
  min?: number
  max?: number
  /** undefined em um lado = sem limite daquele lado */
  onApply: (min: number | undefined, max: number | undefined) => void
}

const thumbClass =
  'size-[18px] rounded-full border-[3px] border-ink bg-primary shadow-[0_0_0_1px_var(--figma-primary)] outline-offset-2 has-focus-visible:outline-2 has-focus-visible:outline-ring data-dragging:scale-110'

/**
 * Faixa de preço: o slider e os campos editam o mesmo rascunho, aplicado com "Aplicar"
 * (ou Enter). Montado com `key` dos valores aplicados: ao limpar filtros, o rascunho reinicia.
 */
export function PriceRangeFilter({ bounds, min, max, onApply }: PriceRangeFilterProps) {
  const ids = { min: useId(), max: useId(), error: useId(), legend: useId() }
  const lowest = bounds ? floorPrice(Number(bounds.min)) : 0
  const highest = bounds ? ceilPrice(Number(bounds.max)) : 0
  const ready = bounds !== undefined && highest > lowest

  const clamp = (value: number) => Math.min(Math.max(value, lowest), highest)
  const [range, setRange] = useState<[number, number]>(() => [
    clamp(min ?? lowest),
    clamp(max ?? highest),
  ])
  const [texts, setTexts] = useState<[string, string]>(() => [
    formatPriceInput(range[0]),
    formatPriceInput(range[1]),
  ])
  const [error, setError] = useState<string | null>(null)

  function handleSliderChange(value: number | readonly number[]) {
    if (typeof value === 'number') return
    const [low = lowest, high = highest] = value
    setRange([low, high])
    setTexts([formatPriceInput(low), formatPriceInput(high)])
    setError(null)
  }

  function handleTextChange(position: 0 | 1, text: string) {
    const nextTexts: [string, string] = position === 0 ? [text, texts[1]] : [texts[0], text]
    setTexts(nextTexts)
    setError(null)
    const parsed = parsePriceInput(text)
    if (parsed === null || Number.isNaN(parsed)) return
    // O slider acompanha o que está sendo digitado, dentro da escala
    setRange(position === 0 ? [clamp(parsed), range[1]] : [range[0], clamp(parsed)])
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const low = parsePriceInput(texts[0]) ?? lowest
    const high = parsePriceInput(texts[1]) ?? highest

    if (Number.isNaN(low) || Number.isNaN(high)) {
      setError('Use um valor com até duas casas decimais, como 1.25.')
      return
    }
    if (low > high) {
      setError('O preço mínimo não pode ser maior que o máximo.')
      return
    }
    setError(null)
    // Nos limites do catálogo o filtro não restringe nada: fica fora da URL
    onApply(low <= lowest ? undefined : low, high >= highest ? undefined : high)
  }

  const inputClass =
    'h-10 w-full min-w-0 rounded-[6px] border border-border-soft bg-ink pr-11 pl-3 text-[15px] text-foreground tabular-nums placeholder:text-brand-secondary aria-invalid:border-destructive'

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      aria-labelledby={ids.legend}
      className="flex flex-col gap-4"
    >
      <h3 id={ids.legend} className="text-lg leading-6 font-bold text-foreground">
        Preço (ETH)
      </h3>

      <Slider.Root
        value={range}
        onValueChange={handleSliderChange}
        min={lowest}
        max={highest}
        step={PRICE_STEP}
        minStepsBetweenValues={1}
        disabled={!ready}
        className={cn('px-1', !ready && 'opacity-50')}
      >
        <Slider.Control className="flex h-6 w-full cursor-pointer touch-none items-center select-none">
          <Slider.Track className="h-1 w-full rounded-full bg-border-soft select-none">
            <Slider.Indicator className="rounded-full bg-primary select-none" />
            <Slider.Thumb
              index={0}
              getAriaLabel={() => 'Preço mínimo'}
              getAriaValueText={(_formatted, value) => `${formatPriceInput(value)} ETH`}
              className={thumbClass}
            />
            <Slider.Thumb
              index={1}
              getAriaLabel={() => 'Preço máximo'}
              getAriaValueText={(_formatted, value) => `${formatPriceInput(value)} ETH`}
              className={thumbClass}
            />
          </Slider.Track>
        </Slider.Control>
      </Slider.Root>

      <div className="grid grid-cols-2 gap-3">
        {(
          [
            { id: ids.min, label: 'Mínimo', position: 0 },
            { id: ids.max, label: 'Máximo', position: 1 },
          ] as const
        ).map((field) => (
          <div key={field.id} className="flex flex-col gap-1.5">
            <label htmlFor={field.id} className="text-sm text-text-secondary">
              {field.label}
            </label>
            <div className="relative">
              <input
                id={field.id}
                inputMode="decimal"
                autoComplete="off"
                value={texts[field.position]}
                onChange={(event) => handleTextChange(field.position, event.target.value)}
                disabled={!ready}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? ids.error : undefined}
                className={inputClass}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs font-medium text-brand-secondary"
              >
                ETH
              </span>
            </div>
          </div>
        ))}
      </div>

      <p id={ids.error} role="alert" className="text-sm text-destructive empty:hidden">
        {error}
      </p>

      <button
        type="submit"
        disabled={!ready}
        className="h-10 rounded-[6px] bg-primary text-base font-bold text-ink transition-colors hover:bg-primary/85 disabled:cursor-not-allowed disabled:opacity-50"
      >
        Aplicar
      </button>
    </form>
  )
}
