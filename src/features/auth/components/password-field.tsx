import { EyeIcon, EyeOffIcon } from 'lucide-react'
import { useState, type ComponentProps } from 'react'
import { TextField } from './text-field'

type PasswordFieldProps = Omit<ComponentProps<typeof TextField>, 'type' | 'end'>

/** Senha com botão de mostrar/ocultar (o ícone de olho do Figma). */
export function PasswordField(props: PasswordFieldProps) {
  const [visible, setVisible] = useState(false)

  return (
    <TextField
      {...props}
      type={visible ? 'text' : 'password'}
      end={
        <button
          type="button"
          onClick={() => setVisible((value) => !value)}
          aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'}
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
