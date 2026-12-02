import { describeQueryError } from '@/shared/api/describe-error'
import { cn } from '@/shared/lib/utils'

interface QueryErrorStateProps {
  title: string
  error: unknown
  onRetry: () => void
  isRetrying?: boolean
  className?: string
}

/** Erro de carregamento com ação para tentar de novo (role="alert" avisa leitores de tela). */
export function QueryErrorState({
  title,
  error,
  onRetry,
  isRetrying = false,
  className,
}: QueryErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center gap-3 rounded-lg border border-border-soft bg-surface-card px-6 py-10 text-center',
        className,
      )}
    >
      <p className="text-lg font-bold text-foreground">{title}</p>
      <p className="max-w-md text-sm leading-6 text-text-secondary">{describeQueryError(error)}</p>
      <button
        type="button"
        onClick={onRetry}
        disabled={isRetrying}
        className="mt-2 inline-flex h-10 items-center justify-center rounded-[6px] bg-primary px-5 text-base font-bold text-ink transition-colors hover:bg-primary/85 disabled:cursor-wait disabled:opacity-70"
      >
        {isRetrying ? 'Tentando de novo…' : 'Tentar novamente'}
      </button>
    </div>
  )
}
