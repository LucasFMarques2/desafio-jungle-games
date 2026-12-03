import { useQuery } from '@tanstack/react-query'
import { catalogListQueryOptions } from '@/features/catalog/api/catalog-queries'
import { NftCard, NftCardSkeleton } from '@/features/catalog/components/nft-card'
import type { NftDetail, NftSummary } from '@/shared/api/contracts/nft'

const RELATED_COUNT = 5

const listClass =
  'grid auto-cols-[minmax(150px,44%)] grid-flow-col gap-4 overflow-x-auto pb-2 [scrollbar-width:thin] sm:auto-cols-[minmax(180px,30%)] lg:grid-flow-row lg:grid-cols-5 lg:gap-[26px] lg:overflow-visible lg:pb-0'

/**
 * Mais NFTs abaixo do detalhe: primeiro os da mesma coleção; se ela tiver poucos,
 * completa com os mais recentes do catálogo (e o título passa a dizer isso).
 */
export function RelatedNfts({ nft }: { nft: NftDetail }) {
  const sameCollection = useQuery(
    catalogListQueryOptions({
      collections: [nft.collection],
      networks: [],
      tab: 'todos',
      sort: 'recentes',
      page: 1,
      perPage: RELATED_COUNT + 1,
    }),
  )
  const trending = useQuery(
    catalogListQueryOptions({
      collections: [],
      networks: [],
      tab: 'todos',
      sort: 'recentes',
      page: 1,
      perPage: RELATED_COUNT * 2,
    }),
  )

  const fromCollection = (sameCollection.data?.items ?? []).filter((item) => item.id !== nft.id)
  const seen = new Set([nft.id, ...fromCollection.map((item) => item.id)])
  const others = (trending.data?.items ?? []).filter((item) => !seen.has(item.id))
  const items: NftSummary[] = [...fromCollection, ...others].slice(0, RELATED_COUNT)

  const isPending = sameCollection.isPending || trending.isPending
  // Se as duas listas falharem, a seção simplesmente não aparece
  if (!isPending && items.length === 0) return null

  const onlyCollection = items.every((item) => item.collection === nft.collection)
  const title = onlyCollection ? 'Mais desta coleção' : 'Você também pode gostar'

  return (
    <section aria-labelledby="relacionados-titulo" className="flex flex-col gap-8">
      <h2
        id="relacionados-titulo"
        className="border-b border-border-soft pb-3 text-[15px] leading-4 font-bold text-foreground md:text-[17px]"
      >
        {isPending ? 'Mais desta coleção' : title}
      </h2>
      <ul className={`${listClass} snap-x snap-mandatory lg:snap-none`}>
        {isPending
          ? Array.from({ length: RELATED_COUNT }, (_, index) => (
              <li key={index}>
                <NftCardSkeleton />
              </li>
            ))
          : items.map((item) => (
              <li key={item.id} className="snap-start">
                <NftCard nft={item} />
              </li>
            ))}
      </ul>
    </section>
  )
}
