import { createFileRoute } from '@tanstack/react-router'
import { nftDetailQueryOptions } from '@/features/nft-detail/api/nft-detail-queries'
import { detailSearchSchema } from '@/features/nft-detail/model/detail-search'
import { NftDetailPage } from '@/features/nft-detail/pages/nft-detail-page'

export const Route = createFileRoute('/nft/$nftId')({
  validateSearch: detailSearchSchema,
  loader: ({ context: { queryClient }, params }) => {
    void queryClient.prefetchQuery(nftDetailQueryOptions(params.nftId))
  },
  component: NftDetailPage,
})
