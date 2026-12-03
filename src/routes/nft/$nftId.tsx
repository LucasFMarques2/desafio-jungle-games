import { createFileRoute } from '@tanstack/react-router'
import { nftDetailQueryOptions } from '@/features/nft-detail/api/nft-detail-queries'
import { detailSearchSchema } from '@/features/nft-detail/model/detail-search'
import { NftDetailPage } from '@/features/nft-detail/pages/nft-detail-page'

export const Route = createFileRoute('/nft/$nftId')({
  validateSearch: detailSearchSchema,
  // Dispara a requisição sem esperar: a tela abre na hora com skeleton,
  // e passar o mouse num card já adianta o detalhe (preload por intenção)
  loader: ({ context: { queryClient }, params }) => {
    void queryClient.prefetchQuery(nftDetailQueryOptions(params.nftId))
  },
  component: NftDetailPage,
})
