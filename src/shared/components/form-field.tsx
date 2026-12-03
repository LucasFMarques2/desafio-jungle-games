import { ChevronDownIcon, EyeIcon, EyeOffIcon } from 'lucide-react'
import {
  useId,
  useState,
  type ComponentProps,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react'
import { cn } from '@/shared/lib/utils'

/** Borda, foco (só a borda laranja, como no Figma) e erro iguais em todos os campos. */
export const fieldControlClass =
  'w-full rounded-[10px] border border-border bg-transparent px-4 text-sm text-foreground transition-colors placeholder:text-brand-secondary focus:border-primary focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-destructive md:rounded-[4px] md:px-3'

interface FieldShellProps {
  label: string
  required?: boolean
  error?: string
  hint?: string
  className?: string
  children: (control: {
    id: string
    describedBy: string | undefined
    invalid: boolean
  }) => ReactNode
}

/** Rótulo visível (com * laranja nos obrigatórios), campo e mensagem ligada por aria-describedby. */
function FieldShell({ label, required, error, hint, className, children }: FieldShellProps) {
  const id = useId()
  const messageId = `${id}-mensagem`
  const message = error ?? hint
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-sm text-foreground">
        {label}
        {required && (
          <span aria-hidden="true" className="ml-0.5 text-primary">
            *
          </span>
        )}
      </label>
      {children({ id, describedBy: message ? messageId : undefined, invalid: Boolean(error) })}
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

type Common = Pick<FieldShellProps, 'label' | 'required' | 'error' | 'hint'> & {
  wrapperClassName?: string
}

export function InputField({
  label,
  required,
  error,
  hint,
  wrapperClassName,
  className,
  start,
  end,
  ...props
}: Common &
  Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> & {
    /** Conteúdo fixo antes do campo (ex.: sufixo ".eth" do Figma) */
    start?: ReactNode
    /** Conteúdo dentro do campo, à direita (ex.: mostrar senha) */
    end?: ReactNode
  }) {
  return (
    <FieldShell
      label={label}
      required={required}
      error={error}
      hint={hint}
      className={wrapperClassName}
    >
      {({ id, describedBy, invalid }) => (
        <div className="flex gap-2">
          {start}
          <div className="relative min-w-0 flex-1">
            <input
              id={id}
              required={required}
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
              className={cn(fieldControlClass, 'h-[50px] md:h-10', end && 'pr-11', className)}
              {...props}
            />
            {end && <div className="absolute inset-y-0 right-1.5 flex items-center">{end}</div>}
          </div>
        </div>
      )}
    </FieldShell>
  )
}

/** Senha com rótulo visível e o botão de olho (mostrar/ocultar) do Figma. */
export function PasswordInputField(props: Omit<ComponentProps<typeof InputField>, 'type' | 'end'>) {
  const [visible, setVisible] = useState(false)
  return (
    <InputField
      {...props}
      type={visible ? 'text' : 'password'}
      end={
        <button
          type="button"
          onClick={() => setVisible((value) => !value)}
          aria-label={
            visible
              ? `Ocultar ${props.label.toLowerCase()}`
              : `Mostrar ${props.label.toLowerCase()}`
          }
          aria-pressed={visible}
          className="grid size-8 place-items-center rounded-sm text-brand-secondary transition-colors hover:text-text-accent"
        >
          {visible ? (
            <EyeOffIcon aria-hidden="true" className="size-[18px]" />
          ) : (
            <EyeIcon aria-hidden="true" className="size-[18px]" />
          )}
        </button>
      }
    />
  )
}

export function TextareaField({
  label,
  required,
  error,
  hint,
  wrapperClassName,
  className,
  ...props
}: Common & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'>) {
  return (
    <FieldShell
      label={label}
      required={required}
      error={error}
      hint={hint}
      className={wrapperClassName}
    >
      {({ id, describedBy, invalid }) => (
        <textarea
          id={id}
          required={required}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          className={cn(fieldControlClass, 'min-h-[120px] resize-y py-3', className)}
          {...props}
        />
      )}
    </FieldShell>
  )
}

export function SelectField({
  label,
  required,
  error,
  hint,
  wrapperClassName,
  className,
  children,
  ...props
}: Common & Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id'>) {
  return (
    <FieldShell
      label={label}
      required={required}
      error={error}
      hint={hint}
      className={wrapperClassName}
    >
      {({ id, describedBy, invalid }) => (
        <div className="relative">
          <select
            id={id}
            required={required}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            className={cn(
              fieldControlClass,
              'h-[50px] appearance-none bg-ink pr-10 md:h-10 [&>option]:bg-ink',
              className,
            )}
            {...props}
          >
            {children}
          </select>
          <ChevronDownIcon
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-text-secondary"
          />
        </div>
      )}
    </FieldShell>
  )
}
