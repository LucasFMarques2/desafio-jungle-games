import { TagIcon, XIcon } from 'lucide-react'
import { useId, useState, type FormEvent } from 'react'
import type { CartCoupon } from '@/shared/api/contracts/cart'
import { isApiError } from '@/shared/api/errors'
import { cn } from '@/shared/lib/utils'
import { useApplyCoupon, useRemoveCoupon } from '../hooks/use-cart'

/** Código promocional: aplica, mostra o aplicado (com remover) e os erros da API no campo. */
export function CouponForm({ coupon }: { coupon: CartCoupon | null }) {
  const inputId = useId()
  const errorId = `${inputId}-erro`
  const apply = useApplyCoupon()
  const remove = useRemoveCoupon()
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!code.trim()) {
      setError('Digite o código do cupom.')
      return
    }
    setError(null)
    apply.mutate(code, {
      onSuccess: () => setCode(''),
      onError: (failure) =>
        setError(
          isApiError(failure)
            ? (failure.fields.code ?? failure.message)
            : 'Não foi possível aplicar o cupom.',
        ),
    })
  }

  if (coupon) {
    return (
      <div className="flex flex-col gap-2">
        <p className="text-xs font-bold text-foreground">Código promocional</p>
        <div className="flex items-center justify-between gap-3 rounded-[6px] border border-primary/60 bg-primary/10 px-3 py-2">
          <p className="flex min-w-0 items-center gap-2 text-sm text-text-accent">
            <TagIcon aria-hidden="true" className="size-4 shrink-0" />
            <span className="truncate">
              <strong>{coupon.code}</strong> · {coupon.description}
            </span>
          </p>
          <button
            type="button"
            onClick={() => remove.mutate()}
            disabled={remove.isPending}
            aria-label={`Remover cupom ${coupon.code}`}
            className="grid size-6 shrink-0 place-items-center rounded-full text-text-secondary hover:text-foreground disabled:opacity-50"
          >
            <XIcon aria-hidden="true" className="size-4" />
          </button>
        </div>
        {coupon.message && <p className="text-xs text-text-accent">{coupon.message}</p>}
      </div>
    )
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-2">
      <label htmlFor={inputId} className="text-xs font-bold text-foreground">
        Código promocional
      </label>
      <div
        className={cn(
          'flex h-[45px] items-center gap-2 rounded-full border bg-ink p-1 pl-4 transition-colors focus-within:border-primary md:h-9 md:rounded-[6px] md:p-0.5 md:pl-3',
          error ? 'border-destructive' : 'border-border-soft',
        )}
      >
        <input
          id={inputId}
          value={code}
          onChange={(event) => {
            setCode(event.target.value)
            if (error) setError(null)
          }}
          placeholder="Digite o código promocional..."
          autoComplete="off"
          autoCapitalize="characters"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="min-w-0 flex-1 bg-transparent text-xs text-foreground uppercase placeholder:text-brand-secondary placeholder:normal-case focus-visible:outline-none"
        />
        <button
          type="submit"
          disabled={apply.isPending}
          className="h-full shrink-0 rounded-full bg-[linear-gradient(135deg,#e89b55,#b8743d)] px-5 text-sm font-bold text-ink transition-opacity hover:opacity-90 disabled:opacity-60 md:rounded-[4px] md:bg-primary md:bg-none md:px-3 md:text-xs"
        >
          {apply.isPending ? 'Aplicando…' : 'Aplicar'}
        </button>
      </div>
      {error && (
        <p id={errorId} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </form>
  )
}
