import { queryOptions } from '@tanstack/react-query'
import { fetchNftDetail } from './nft-detail-service'

export const nftDetailKeys = {
  all: ['nft-detail'] as const,
  detail: (id: string) => [...nftDetailKeys.all, id] as const,
}

export function nftDetailQueryOptions(id: string) {
  return queryOptions({
    queryKey: nftDetailKeys.detail(id),
    queryFn: ({ signal }) => fetchNftDetail(id, signal),
  })
}
