import { StarIcon } from 'lucide-react'
import { formatRating } from '@/shared/lib/format-rating'
import { cn } from '@/shared/lib/utils'

interface RatingStarsProps {
  /** Nota de 0 a 5 (aceita casas decimais) */
  value: number
  className?: string
  starClassName?: string
}

/** Cinco estrelas: as inteiras ficam cheias, como no Figma (4,8 → quatro cheias e uma apagada). */
export function RatingStars({ value, className, starClassName }: RatingStarsProps) {
  const filled = Math.floor(value)

  return (
    <span
      role="img"
      aria-label={`Nota ${formatRating(value)} de 5`}
      className={cn('inline-flex items-center gap-1', className)}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <StarIcon
          key={star}
          aria-hidden="true"
          className={cn(
            'size-[15px]',
            star <= filled ? 'fill-primary text-primary' : 'fill-border-soft text-border-soft',
            starClassName,
          )}
        />
      ))}
    </span>
  )
}
