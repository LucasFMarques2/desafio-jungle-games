import { useId, type InputHTMLAttributes, type ReactNode } from 'react'
import { cn } from '@/shared/lib/utils'

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  label: string
  error?: string
  hint?: string
  end?: ReactNode
}

export function TextField({ label, error, hint, end, className, ...props }: TextFieldProps) {
  const id = useId()
  const messageId = `${id}-mensagem`
  const message = error ?? hint

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? messageId : undefined}
          className={cn(
            'h-[50px] w-full rounded-[10px] border border-border bg-transparent px-4 text-sm text-foreground transition-colors placeholder:text-brand-secondary focus:border-primary focus-visible:outline-none aria-invalid:border-destructive md:h-10 md:rounded-[6px]',
            end ? 'pr-12' : undefined,
            className,
          )}
          {...props}
        />
        {end && <div className="absolute inset-y-0 right-2 flex items-center">{end}</div>}
      </div>
      {message && (
        <p
          id={messageId}
          className={cn('text-xs leading-5', error ? 'text-destructive' : 'text-text-secondary')}
        >
          {message}
        </p>
      )}
    </div>
  )
}
