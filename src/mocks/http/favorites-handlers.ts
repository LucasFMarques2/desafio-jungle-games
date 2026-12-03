import { http, HttpResponse, type DefaultBodyType, type PathParams } from 'msw'
import type { Favorites } from '@/shared/api/contracts/auth'
import type { ApiErrorBody } from '@/shared/api/errors'
import { authenticate } from '../auth/sessions'
import { getDb, updateDb } from '../db/store'
import { apiError } from './responses'

type Body<T> = T | ApiErrorBody

const SESSION_REQUIRED = 'Entre na sua conta para usar os favoritos.'

/** Favoritos exigem login: sem sessão (ou vencida) respondem 401 session_invalid. */
export const favoritesHandlers = [
  http.get<PathParams, DefaultBodyType, Body<Favorites>>('/api/favorites', ({ request }) => {
    const auth = authenticate(request)
    if (auth.kind !== 'user') return apiError('session_invalid', SESSION_REQUIRED)
    return HttpResponse.json<Favorites>({ nftIds: getDb().favorites[auth.user.id] ?? [] })
  }),

  http.put<{ nftId: string }, DefaultBodyType, Body<Favorites>>(
    '/api/favorites/:nftId',
    ({ request, params }) => {
      const auth = authenticate(request)
      if (auth.kind !== 'user') return apiError('session_invalid', SESSION_REQUIRED)
      if (!getDb().nfts.some((nft) => nft.id === params.nftId)) {
        return apiError('not_found', 'NFT não encontrado.')
      }
      const nftIds = updateDb((db) => {
        const list = (db.favorites[auth.user.id] ??= [])
        // Idempotente: favoritar duas vezes não duplica
        if (!list.includes(params.nftId)) list.unshift(params.nftId)
        return [...list]
      })
      return HttpResponse.json<Favorites>({ nftIds })
    },
  ),

  http.delete<{ nftId: string }, DefaultBodyType, Body<Favorites>>(
    '/api/favorites/:nftId',
    ({ request, params }) => {
      const auth = authenticate(request)
      if (auth.kind !== 'user') return apiError('session_invalid', SESSION_REQUIRED)
      const nftIds = updateDb((db) => {
        const list = (db.favorites[auth.user.id] ?? []).filter((id) => id !== params.nftId)
        db.favorites[auth.user.id] = list
        return [...list]
      })
      return HttpResponse.json<Favorites>({ nftIds })
    },
  ),
]
