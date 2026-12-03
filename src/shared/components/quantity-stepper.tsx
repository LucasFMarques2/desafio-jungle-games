import { MinusIcon, PlusIcon } from 'lucide-react'
import { cn } from '@/shared/lib/utils'

interface QuantityStepperProps {
  value: number
  max: number
  onChange: (value: number) => void
  min?: number
  /** Nome do grupo para leitores de tela */
  label?: string
  /** lg: botões altos do detalhe (desktop) · sm: barra de compra do mobile · xs: linhas do carrinho */
  size?: 'lg' | 'sm' | 'xs'
  disabled?: boolean
  className?: string
}

const buttonSize = {
  lg: 'h-[49.5px] w-[33px] [&_svg]:size-5',
  sm: 'h-[30px] w-5 [&_svg]:size-3.5',
  xs: 'size-5 [&_svg]:size-3',
}

/**
 * Seletor de quantidade. Os botões desabilitam nos limites (sugestão #10 do Figma),
 * e o valor muda com anúncio para leitores de tela.
 */
export function QuantityStepper({
  value,
  max,
  onChange,
  min = 1,
  label = 'Quantidade',
  size = 'lg',
  disabled = false,
  className,
}: QuantityStepperProps) {
  const buttonClass = cn(
    'grid shrink-0 place-items-center rounded-full border border-ink bg-primary text-ink shadow-[0_6.6px_9.9px_rgba(20,13,10,0.15)] transition-colors hover:bg-primary/85 disabled:cursor-not-allowed disabled:opacity-40',
    buttonSize[size],
  )

  return (
    <div
      role="group"
      aria-label={label}
      className={cn('flex items-center', size === 'xs' ? 'gap-2' : 'gap-3', className)}
    >
      <button
        type="button"
        aria-label="Diminuir quantidade"
        disabled={disabled || value <= min}
        onClick={() => onChange(value - 1)}
        className={buttonClass}
      >
        <MinusIcon aria-hidden="true" strokeWidth={2.5} />
      </button>
      <output
        aria-live="polite"
        className={cn(
          'min-w-[2ch] text-center text-foreground tabular-nums',
          size === 'lg' ? 'text-xl leading-7' : size === 'sm' ? 'text-lg leading-6' : 'text-sm',
        )}
      >
        {value}
      </output>
      <button
        type="button"
        aria-label="Aumentar quantidade"
        disabled={disabled || value >= max}
        onClick={() => onChange(value + 1)}
        className={buttonClass}
      >
        <PlusIcon aria-hidden="true" strokeWidth={2.5} />
      </button>
    </div>
  )
}
