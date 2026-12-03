import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/utils'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/tooltip'

interface ComingSoonProps {
  label: string
  children: ReactNode
  className?: string
}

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
