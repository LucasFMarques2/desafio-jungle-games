import { useRouter } from '@tanstack/react-router'
import { ArrowLeftIcon, ZoomInIcon } from 'lucide-react'
import { useState } from 'react'
import type { NftDetail } from '@/shared/api/contracts/nft'
import { ComingSoon } from '@/shared/components/coming-soon'
import { NftImage } from '@/shared/components/nft-image'
import { useCarousel } from '@/shared/hooks/use-carousel'
import { FavoriteIcon } from '@/shared/icons/icons'
import { cn } from '@/shared/lib/utils'
import { ImageZoomDialog } from './image-zoom-dialog'

interface NftGalleryProps {
  nft: NftDetail
}

/**
 * Galeria do detalhe. Desktop/tablet: miniaturas à esquerda + imagem principal com lupa.
 * Mobile: imagem no topo (com voltar e favoritar), troca por arraste ou pelos indicadores.
 */
export function NftGallery({ nft }: NftGalleryProps) {
  const router = useRouter()
  const images = nft.gallery
  const gallery = useCarousel({ count: images.length, autoplay: false })
  const [zoomOpen, setZoomOpen] = useState(false)
  const current = images[gallery.index] ?? nft.image

  function goBack() {
    // Acesso direto (sem histórico no app) volta para o catálogo
    if (window.history.length > 1) router.history.back()
    else void router.navigate({ to: '/' })
  }

  return (
    <div className="bg-surface-card px-7 pt-6 pb-14 md:bg-transparent md:p-0">
      {/* Topo do mobile (no desktop a navegação fica no header e na trilha) */}
      <div className="mb-2 flex items-center justify-between md:hidden">
        <button
          type="button"
          onClick={goBack}
          aria-label="Voltar"
          className="grid size-[35px] place-items-center rounded-full bg-ink/70 text-foreground"
        >
          <ArrowLeftIcon aria-hidden="true" className="size-5" />
        </button>
        <ComingSoon
          label={`Favoritar ${nft.name}`}
          className="grid size-[35px] place-items-center rounded-full bg-ink/70 text-primary"
        >
          <FavoriteIcon />
        </ComingSoon>
      </div>

      <div className="flex gap-7 md:items-center">
        {images.length > 1 && (
          <ul
            aria-label="Imagens do NFT"
            className="hidden w-[100px] shrink-0 flex-col gap-4 md:flex"
          >
            {images.map((image, index) => {
              const active = index === gallery.index
              return (
                <li key={index}>
                  <button
                    type="button"
                    onClick={() => gallery.goTo(index)}
                    aria-label={`Mostrar imagem ${index + 1} de ${images.length}`}
                    aria-current={active ? 'true' : undefined}
                    className={cn(
                      'block size-[100px] overflow-hidden rounded-lg border bg-surface-card transition-colors',
                      active ? 'border-primary' : 'border-transparent hover:border-border-soft',
                    )}
                  >
                    <NftImage
                      image={image}
                      alt=""
                      sizes="100px"
                      className="size-full object-cover"
                    />
                  </button>
                </li>
              )
            })}
          </ul>
        )}

        <div
          role="region"
          aria-roledescription="galeria"
          aria-label={`Imagens de ${nft.name}`}
          className="relative min-w-0 flex-1 touch-pan-y select-none md:flex-none"
          {...gallery.regionProps}
        >
          <div className="relative md:size-[444px] md:rounded-[6px] md:bg-surface-card md:p-5">
            <div className="relative aspect-square overflow-hidden rounded-[24px] md:size-[404px]">
              {images.map((image, index) => {
                const active = index === gallery.index
                return (
                  <div
                    key={index}
                    inert={!active}
                    className={cn(
                      'absolute inset-0 transition-opacity duration-300',
                      active ? 'opacity-100' : 'opacity-0',
                    )}
                  >
                    <NftImage
                      image={image}
                      sizes="(min-width: 768px) 404px, 100vw"
                      priority={index === 0}
                      className="size-full object-cover"
                    />
                  </div>
                )
              })}
            </div>

            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              aria-label="Ampliar imagem"
              className="absolute top-3 right-3 grid size-[30px] place-items-center rounded-full bg-ink/80 text-foreground transition-colors hover:text-text-accent md:top-[15px] md:right-[15px]"
            >
              <ZoomInIcon aria-hidden="true" className="size-4" />
            </button>
          </div>

          {/* Indicadores do mobile, um pouco abaixo da imagem (comentário #24) */}
          {images.length > 1 && (
            <div
              role="group"
              aria-label="Escolher imagem"
              className="absolute inset-x-0 -bottom-9 flex justify-center md:hidden"
            >
              {images.map((_, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => gallery.goTo(index)}
                  aria-label={`Mostrar imagem ${index + 1} de ${images.length}`}
                  aria-current={index === gallery.index ? 'true' : undefined}
                  className="grid size-6 place-items-center"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'block size-[7px] rounded-full transition-colors',
                      index === gallery.index ? 'bg-primary' : 'bg-border-soft',
                    )}
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <ImageZoomDialog
        open={zoomOpen}
        onOpenChange={setZoomOpen}
        image={current}
        title={`${nft.name}: imagem ${gallery.index + 1} de ${images.length}`}
      />
    </div>
  )
}
