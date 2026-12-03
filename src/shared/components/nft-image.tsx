import type { NftImage as NftImageData } from '@/shared/api/contracts/nft'

interface NftImageProps {
  image: NftImageData
  sizes: string
  className?: string
  priority?: boolean
  alt?: string
}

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
