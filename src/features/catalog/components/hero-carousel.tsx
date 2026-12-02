import { Link } from '@tanstack/react-router'
import { PauseIcon, PlayIcon } from 'lucide-react'
import type { NftSummary } from '@/shared/api/contracts/nft'
import { NftImage } from '@/shared/components/nft-image'
import { useCarousel } from '@/shared/hooks/use-carousel'
import { cn } from '@/shared/lib/utils'

interface HeroCarouselProps {
  slides: NftSummary[]
}

/**
 * Carrossel de NFTs do topo: gira sozinho e também troca pelos indicadores ou arrastando no touch.
 * Cada slide leva para a página do NFT.
 */
export function HeroCarousel({ slides }: HeroCarouselProps) {
  const carousel = useCarousel({ count: slides.length })
  const current = slides[carousel.index]
  const upcoming = slides[(carousel.index + 1) % slides.length]

  return (
    <div
      role="region"
      aria-roledescription="carrossel"
      aria-label="NFTs em destaque"
      className="flex touch-pan-y flex-col items-center gap-3 select-none md:gap-7"
      {...carousel.regionProps}
    >
      <div className="relative">
        <div className="relative size-[138px] md:size-[450px]">
          {slides.map((nft, index) => {
            const active = index === carousel.index
            return (
              <div
                key={nft.id}
                role="group"
                aria-roledescription="slide"
                aria-label={`${index + 1} de ${slides.length}`}
                inert={!active}
                className={cn(
                  'absolute inset-0 transition-opacity duration-500 ease-out',
                  active ? 'opacity-100' : 'opacity-0',
                )}
              >
                <Link
                  to="/nft/$nftId"
                  params={{ nftId: nft.id }}
                  draggable={false}
                  className="block size-full overflow-hidden rounded-2xl md:rounded-[24px]"
                >
                  <NftImage
                    image={nft.image}
                    alt=""
                    sizes="(min-width: 768px) 450px, 138px"
                    priority={index === 0}
                    className="size-full object-cover"
                  />
                  <span className="sr-only">Ver {nft.name}</span>
                </Link>
              </div>
            )
          })}
        </div>

        {/* Mobile: miniatura do próximo slide (no Figma, a segunda arte menor) */}
        {upcoming && slides.length > 1 && (
          <button
            type="button"
            onClick={carousel.next}
            aria-label={`Próximo destaque: ${upcoming.name}`}
            className="absolute -bottom-2 -left-3 size-[58px] overflow-hidden rounded-2xl border-2 border-ink md:hidden"
          >
            <NftImage
              image={upcoming.image}
              alt=""
              sizes="58px"
              className="size-full object-cover"
            />
          </button>
        )}
      </div>

      {slides.length > 1 && (
        <div className="flex items-center gap-2 md:gap-3">
          <div role="group" aria-label="Escolher destaque" className="flex items-center">
            {slides.map((nft, index) => {
              const active = index === carousel.index
              return (
                <button
                  key={nft.id}
                  type="button"
                  onClick={() => carousel.goTo(index)}
                  aria-label={`Mostrar destaque ${index + 1}: ${nft.name}`}
                  aria-current={active ? 'true' : undefined}
                  className="grid size-6 place-items-center rounded-full"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'block size-[7px] rounded-full transition-colors md:size-2',
                      active ? 'bg-primary' : 'bg-border-soft hover:bg-brand-secondary',
                    )}
                  />
                </button>
              )
            })}
          </div>

          {carousel.canAutoplay && (
            <button
              type="button"
              onClick={carousel.togglePause}
              aria-label={
                carousel.pausedByUser ? 'Retomar rotação automática' : 'Pausar rotação automática'
              }
              className="grid size-6 place-items-center rounded-full text-text-secondary transition-colors hover:text-text-accent"
            >
              {carousel.pausedByUser ? (
                <PlayIcon aria-hidden="true" className="size-3.5" />
              ) : (
                <PauseIcon aria-hidden="true" className="size-3.5" />
              )}
            </button>
          )}
        </div>
      )}

      {/* Anuncia a troca só quando a pessoa controla o carrossel (girando sozinho seria ruído) */}
      <p aria-live={carousel.isPlaying ? 'off' : 'polite'} className="sr-only">
        {current ? `Destaque ${carousel.index + 1} de ${slides.length}: ${current.name}` : ''}
      </p>
    </div>
  )
}
