import { queryOptions } from '@tanstack/react-query'
import { fetchNftDetail } from './nft-detail-service'

export const nftDetailKeys = {
  all: ['nft-detail'] as const,
  detail: (id: string) => [...nftDetailKeys.all, id] as const,
}

/**
 * Detalhe de um NFT. 404 não é repetido (só falhas transitórias são, ver query-client):
 * a tela mostra "NFT não encontrado" na hora.
 */
export function nftDetailQueryOptions(id: string) {
  return queryOptions({
    queryKey: nftDetailKeys.detail(id),
    queryFn: ({ signal }) => fetchNftDetail(id, signal),
  })
}
