import { getRouteApi } from '@tanstack/react-router'
import { PagePlaceholder } from '@/shared/components/page-placeholder'

const route = getRouteApi('/nft/$nftId')

export function NftDetailPage() {
  const { nftId } = route.useParams()
  return <PagePlaceholder title={`Detalhes do NFT ${nftId}`} stage="etapa 2" />
}
