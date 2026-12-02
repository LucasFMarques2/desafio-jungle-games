import type { NftImage as NftImageData } from '@/shared/api/contracts/nft'

interface NftImageProps {
  image: NftImageData
  /** Largura em que a imagem aparece em cada breakpoint (atributo `sizes`) */
  sizes: string
  className?: string
  /** Imagem principal da tela (LCP): carrega na hora e com prioridade */
  priority?: boolean
  /** Texto alternativo; "" quando a imagem é decorativa ou o nome já está ao lado */
  alt?: string
}

/** Arte do NFT com srcset: o navegador escolhe a menor variante que atende a tela. */
export function NftImage({ image, sizes, className, priority = false, alt }: NftImageProps) {
  const variants = [...image.variants].sort((a, b) => a.width - b.width)
  const fallback = variants.find((variant) => variant.width >= 480) ?? variants.at(-1)

  return (
    <img
      src={fallback?.url}
      srcSet={variants.map((variant) => `${variant.url} ${variant.width}w`).join(', ')}
      sizes={sizes}
      alt={alt ?? image.alt}
      width={fallback?.width}
      height={fallback?.width}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      decoding="async"
      draggable={false}
      className={className}
    />
  )
}
