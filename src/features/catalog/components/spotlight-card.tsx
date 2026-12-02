import { Link } from '@tanstack/react-router'
import { NftImage } from '@/shared/components/nft-image'
import { formatEth } from '@/shared/lib/money/eth'
import { Skeleton } from '@/shared/ui/skeleton'
import { useFeatured } from '../hooks/use-catalog-queries'

/**
 * Card "NFT em destaque" da lateral. Segue o mesmo padrão dos cards do grid (moldura, imagem
 * quadrada, nome e preço) e o card inteiro leva para a página do NFT.
 */
export function SpotlightCard() {
  const featured = useFeatured()

  if (featured.isPending) return <Skeleton className="h-[430px] w-full rounded-[20px]" />
  // Sem destaque não há o que mostrar; o catálogo continua funcionando
  if (!featured.data) return null

  const nft = featured.data.spotlight

  return (
    <article className="group relative flex flex-col gap-4 rounded-[20px] bg-[linear-gradient(180deg,rgb(210_138_76/0.10),rgb(210_138_76/0.03))] p-4 outline-offset-2 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-ring">
      {/* Os dois títulos alinhados pela mesma borda (comentário #26) */}
      <header className="flex flex-col gap-0.5 px-1">
        <h2 className="text-xl leading-7 font-bold text-text-accent uppercase">NFT em destaque</h2>
        <p className="text-sm font-bold tracking-[1.4px] text-foreground uppercase">
          Oferta limitada
        </p>
      </header>

      <div className="rounded-[15px] bg-surface-card p-1">
        <div className="aspect-square overflow-hidden rounded-[15px]">
          <NftImage
            image={nft.image}
            alt=""
            sizes="270px"
            className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
          />
        </div>
      </div>

      <div className="flex flex-col gap-1 px-1">
        <h3 className="truncate text-base leading-5 text-foreground">
          <Link
            to="/nft/$nftId"
            params={{ nftId: nft.id }}
            className="after:absolute after:inset-0 after:rounded-[20px] focus-visible:outline-none"
          >
            {nft.name}
          </Link>
        </h3>
        <p className="text-lg font-bold text-text-accent">
          <span className="sr-only">Preço: </span>
          {formatEth(nft.priceEth)}
        </p>
      </div>
    </article>
  )
}
