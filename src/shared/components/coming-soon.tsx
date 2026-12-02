import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/utils'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/tooltip'

interface ComingSoonProps {
  /** Nome da ação, lido por leitores de tela junto com "em breve" */
  label: string
  children: ReactNode
  className?: string
}

/**
 * Item fora do escopo desta versão: mantém o visual do layout, mas não navega nem executa nada.
 * Continua focável (aria-disabled em vez de disabled) para o aviso chegar a quem usa teclado.
 */
export function ComingSoon({ label, children, className }: ComingSoonProps) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            aria-disabled="true"
            aria-label={`${label} (em breve)`}
            onClick={(event) => event.preventDefault()}
            className={cn('cursor-not-allowed rounded-sm', className)}
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent>Em breve</TooltipContent>
    </Tooltip>
  )
}
