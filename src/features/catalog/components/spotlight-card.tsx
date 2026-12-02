import { Link } from '@tanstack/react-router'
import { NftImage } from '@/shared/components/nft-image'
import { formatEth } from '@/shared/lib/money/eth'
import { Skeleton } from '@/shared/ui/skeleton'
import { useFeatured } from '../hooks/use-catalog-queries'

/** Card "NFT em destaque" da lateral: o card inteiro leva para a página do NFT. */
export function SpotlightCard() {
  const featured = useFeatured()

  if (featured.isPending) return <Skeleton className="h-[520px] w-full rounded-[22px]" />
  // Sem destaque não há o que mostrar; o catálogo continua funcionando
  if (!featured.data) return null

  const nft = featured.data.spotlight

  return (
    <article className="relative flex flex-col gap-5 rounded-[22px] bg-[linear-gradient(180deg,rgb(210_138_76/0.10),rgb(210_138_76/0.03))] p-5 transition-colors has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-ring">
      {/* Os dois títulos alinhados pela mesma borda (comentário #26) */}
      <header className="flex flex-col gap-1">
        <h2 className="text-2xl font-bold text-text-accent uppercase">NFT em destaque</h2>
        <p className="text-[22px] leading-7 font-bold text-foreground uppercase">Oferta limitada</p>
      </header>

      <div className="aspect-[310/368] overflow-hidden rounded-[22px]">
        <NftImage
          image={nft.image}
          alt=""
          sizes="270px"
          className="size-full object-cover transition-transform duration-300 hover:scale-[1.03]"
        />
      </div>

      <div className="flex items-end justify-between gap-3">
        <h3 className="text-lg leading-6 font-bold text-foreground">
          <Link
            to="/nft/$nftId"
            params={{ nftId: nft.id }}
            className="after:absolute after:inset-0 after:rounded-[22px] focus-visible:outline-none"
          >
            {nft.name}
          </Link>
        </h3>
        <p className="text-lg font-bold whitespace-nowrap text-text-accent">
          <span className="sr-only">Preço: </span>
          {formatEth(nft.priceEth)}
        </p>
      </div>
    </article>
  )
}
