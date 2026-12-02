import { Link } from '@tanstack/react-router'
import type { NftSummary } from '@/shared/api/contracts/nft'
import { ComingSoon } from '@/shared/components/coming-soon'
import { NftImage } from '@/shared/components/nft-image'
import { FavoriteIcon } from '@/shared/icons/icons'
import { formatEth } from '@/shared/lib/money/eth'
import { Skeleton } from '@/shared/ui/skeleton'
import { rarityBadgeLabels } from '../model/catalog-labels'

interface NftCardProps {
  nft: NftSummary
  /** Primeira linha do grid: imagem sem lazy loading */
  priority?: boolean
}

const frameClass =
  'relative rounded-[20px] bg-[linear-gradient(180deg,#241612,#2f1d15)] p-1.5 md:rounded-[15px] md:bg-none md:bg-surface-card md:p-1'

/**
 * Card do grid. O link do nome cobre o card inteiro (after:inset-0), então o card todo é clicável
 * sem aninhar o botão de favoritar dentro do link.
 * Moldura com o mesmo respiro nos quatro lados e imagem quadrada: todos os cards ficam alinhados
 * (comentários #29, #30, #31, #45, #50 e #56).
 */
export function NftCard({ nft, priority = false }: NftCardProps) {
  const soldOut = nft.available === 0
  const badge = soldOut ? 'Esgotado' : rarityBadgeLabels[nft.rarity]

  return (
    <article className="group relative flex h-full flex-col rounded-[20px] outline-offset-4 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-ring md:rounded-[15px]">
      <div className={frameClass}>
        <div className="relative aspect-square overflow-hidden rounded-2xl md:rounded-[15px]">
          <NftImage
            image={nft.image}
            sizes="(min-width: 1024px) 250px, (min-width: 768px) 32vw, 46vw"
            priority={priority}
            className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
          />
          {badge && (
            <span className="absolute bottom-2 left-2 rounded-[8px] bg-primary px-2.5 py-1 text-[11px] leading-4 font-medium text-ink uppercase md:text-xs">
              {badge}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-1 px-1 pt-3 md:pt-4">
        <h3 className="truncate text-[15px] leading-5 text-foreground md:text-base">
          <Link
            to="/nft/$nftId"
            params={{ nftId: nft.id }}
            className="after:absolute after:inset-0 after:rounded-[inherit] focus-visible:outline-none"
          >
            {nft.name}
          </Link>
        </h3>
        <p className="flex flex-wrap items-baseline gap-x-2 text-base font-bold text-text-accent md:text-lg">
          <span className="sr-only">Preço: </span>
          {formatEth(nft.priceEth)}
          {nft.previousPriceEth && (
            <>
              <span className="sr-only">, antes </span>
              <s className="text-sm font-normal text-brand-secondary md:text-lg">
                {formatEth(nft.previousPriceEth)}
              </s>
            </>
          )}
        </p>
      </div>

      {/* Favoritos entram com o login (etapa 3) */}
      <div className="absolute top-3 right-3 z-10 md:hidden">
        <ComingSoon
          label={`Favoritar ${nft.name}`}
          className="grid size-7 place-items-center rounded-full border border-border bg-[#2f1d15] text-primary"
        >
          <FavoriteIcon />
        </ComingSoon>
      </div>
    </article>
  )
}

export function NftCardSkeleton() {
  return (
    <div className="flex flex-col">
      <div className={frameClass}>
        <Skeleton className="aspect-square rounded-2xl md:rounded-[15px]" />
      </div>
      <div className="flex flex-col gap-2 px-1 pt-3 md:pt-4">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-5 w-1/2" />
      </div>
    </div>
  )
}
