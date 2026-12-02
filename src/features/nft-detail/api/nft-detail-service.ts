import { nftDetailSchema, type NftDetail } from '@/shared/api/contracts/nft'
import { parseResponse } from '@/shared/api/parse-response'
import { apiClient } from '@/shared/lib/http/api-client'

export async function fetchNftDetail(id: string, signal?: AbortSignal): Promise<NftDetail> {
  const { data } = await apiClient.get(`/nfts/${encodeURIComponent(id)}`, { signal })
  return parseResponse(nftDetailSchema, data)
}
