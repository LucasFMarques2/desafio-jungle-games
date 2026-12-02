import { http, HttpResponse, type DefaultBodyType } from 'msw'
import type { ApiErrorBody } from '@/shared/api/errors'
import type { NftDetail } from '@/shared/api/contracts/nft'
import { apiError } from './responses'
import { getDb } from '../db/store'
import { toNftDetail } from '../fixtures/nft-details'

type Body<T> = T | ApiErrorBody

/**
 * GET /api/nfts/:id — registrado depois de /api/nfts/featured (o MSW usa o primeiro que casar).
 * Id inexistente responde 404 not_found no formato padrão de erro.
 */
export const nftDetailHandlers = [
  http.get<{ id: string }, DefaultBodyType, Body<NftDetail>>('/api/nfts/:id', ({ params }) => {
    const nft = getDb().nfts.find((item) => item.id === params.id)
    if (!nft) return apiError('not_found', 'NFT não encontrado.')
    return HttpResponse.json<NftDetail>(toNftDetail(nft))
  }),
]
