import { XIcon } from 'lucide-react'
import { useSyncExternalStore } from 'react'
import { dismissToast, getToasts, subscribeToasts } from '@/shared/lib/toast'
import { cn } from '@/shared/lib/utils'

/** Área dos avisos. Fica sempre no DOM para o leitor de tela anunciar o que entrar nela. */
export function Toaster() {
  const toasts = useSyncExternalStore(subscribeToasts, getToasts, getToasts)

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(150px+env(safe-area-inset-bottom))] z-[60] flex flex-col items-center gap-2 px-4 md:bottom-6"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role={toast.tone === 'error' ? 'alert' : 'status'}
          className={cn(
            'pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-lg border px-4 py-3 text-sm shadow-xl',
            toast.tone === 'error'
              ? 'border-destructive/50 bg-surface-card text-foreground'
              : 'border-border-soft bg-surface-card text-foreground',
          )}
        >
          <p className="flex-1 leading-5">{toast.message}</p>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Fechar aviso"
            className="grid size-5 shrink-0 place-items-center rounded-sm text-text-secondary hover:text-foreground"
          >
            <XIcon aria-hidden="true" className="size-4" />
          </button>
        </div>
      ))}
    </div>
  )
}
