import {
  catalogResponseSchema,
  featuredResponseSchema,
  type CatalogQuery,
  type CatalogResponse,
  type FeaturedResponse,
} from '@/shared/api/contracts/nft'
import { parseResponse } from '@/shared/api/parse-response'
import { apiClient } from '@/shared/lib/http/api-client'

/** Monta a querystring de GET /api/nfts sem parâmetros vazios. */
function toApiParams(query: CatalogQuery): Record<string, string | number> {
  const params: Record<string, string | number> = {
    tab: query.tab,
    sort: query.sort,
    page: query.page,
    perPage: query.perPage,
  }
  if (query.q) params.q = query.q
  if (query.collections.length) params.collections = query.collections.join(',')
  if (query.networks.length) params.networks = query.networks.join(',')
  if (query.minPrice !== undefined) params.minPrice = query.minPrice
  if (query.maxPrice !== undefined) params.maxPrice = query.maxPrice
  return params
}

export async function fetchCatalog(query: CatalogQuery, signal?: AbortSignal): Promise<CatalogResponse> {
  const { data } = await apiClient.get('/nfts', { params: toApiParams(query), signal })
  return parseResponse(catalogResponseSchema, data)
}

export async function fetchFeatured(signal?: AbortSignal): Promise<FeaturedResponse> {
  const { data } = await apiClient.get('/nfts/featured', { signal })
  return parseResponse(featuredResponseSchema, data)
}
