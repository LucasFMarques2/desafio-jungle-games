import type { ComponentProps } from 'react'
import { cn } from '@/shared/lib/utils'

/** Bloco de carregamento com shimmer (o movimento some com prefers-reduced-motion). */
function Skeleton({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      aria-hidden="true"
      data-slot="skeleton"
      className={cn('animate-shimmer rounded-md bg-shimmer', className)}
      {...props}
    />
  )
}

export { Skeleton }
