import { favoritesSchema, type Favorites } from '@/shared/api/contracts/auth'
import { parseResponse } from '@/shared/api/parse-response'
import { apiClient } from '@/shared/lib/http/api-client'

export async function fetchFavorites(signal?: AbortSignal): Promise<Favorites> {
  const { data } = await apiClient.get('/favorites', { signal })
  return parseResponse(favoritesSchema, data)
}

export async function addFavorite(nftId: string): Promise<Favorites> {
  const { data } = await apiClient.put(`/favorites/${encodeURIComponent(nftId)}`)
  return parseResponse(favoritesSchema, data)
}

export async function removeFavorite(nftId: string): Promise<Favorites> {
  const { data } = await apiClient.delete(`/favorites/${encodeURIComponent(nftId)}`)
  return parseResponse(favoritesSchema, data)
}
