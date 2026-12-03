import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/utils'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/tooltip'

interface ComingSoonProps {
  label: string
  children: ReactNode
  className?: string
  iconOnly?: boolean
}

export function ComingSoon({ label, children, className, iconOnly = false }: ComingSoonProps) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            aria-disabled="true"
            onClick={(event) => event.preventDefault()}
            className={cn('cursor-not-allowed rounded-sm', className)}
          />
        }
      >
        {children}
        <span className="sr-only">{iconOnly ? `${label} (em breve)` : ' (em breve)'}</span>
      </TooltipTrigger>
      <TooltipContent>Em breve</TooltipContent>
    </Tooltip>
  )
}
