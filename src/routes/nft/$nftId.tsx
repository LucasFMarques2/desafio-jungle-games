import { createFileRoute } from '@tanstack/react-router'
import { NftDetailPage } from '@/features/nft-detail/pages/nft-detail-page'

export const Route = createFileRoute('/nft/$nftId')({
  component: NftDetailPage,
})
