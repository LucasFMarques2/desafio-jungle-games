import { useQuery } from '@tanstack/react-query'
import { catalogListQueryOptions } from '@/features/catalog/api/catalog-queries'
import { NftCard, NftCardSkeleton } from '@/features/catalog/components/nft-card'

const COUNT = 5

/** "Colecionadores também viram": NFTs em alta que ainda não estão no carrinho. */
export function CartSuggestions({ excludeIds }: { excludeIds: string[] }) {
  const list = useQuery(
    catalogListQueryOptions({
      collections: [],
      networks: [],
      tab: 'todos',
      sort: 'recentes',
      page: 1,
      perPage: COUNT + 10,
    }),
  )
  const exclude = new Set(excludeIds)
  const items = (list.data?.items ?? []).filter((item) => !exclude.has(item.id)).slice(0, COUNT)
  if (!list.isPending && items.length === 0) return null

  return (
    <section aria-labelledby="sugestoes-titulo" className="flex flex-col gap-6 px-6 md:px-0">
      <h2
        id="sugestoes-titulo"
        className="border-b border-border-soft pb-3 text-[15px] font-bold text-text-accent"
      >
        Colecionadores também viram
      </h2>
      <ul className="grid auto-cols-[minmax(150px,44%)] grid-flow-col gap-4 overflow-x-auto pb-2 sm:auto-cols-[minmax(180px,30%)] lg:grid-flow-row lg:grid-cols-5 lg:gap-6 lg:overflow-visible">
        {list.isPending
          ? Array.from({ length: COUNT }, (_, index) => (
              <li key={index}>
                <NftCardSkeleton />
              </li>
            ))
          : items.map((item) => (
              <li key={item.id}>
                <NftCard nft={item} />
              </li>
            ))}
      </ul>
    </section>
  )
}
