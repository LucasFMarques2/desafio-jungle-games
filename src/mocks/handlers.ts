import { http, HttpResponse } from 'msw'
import { authHandlers } from './http/auth-handlers'
import { cartHandlers } from './http/cart-handlers'
import { catalogHandlers } from './http/catalog-handlers'
import { checkoutHandlers } from './http/checkout-handlers'
import { favoritesHandlers } from './http/favorites-handlers'
import { networkHandler } from './http/network'
import { nftDetailHandlers } from './http/nft-detail-handlers'
import { profileHandlers } from './http/profile-handlers'
import { walletHandlers } from './http/wallet-handlers'
import { realtimeHandlers } from './realtime/server'

export const handlers = [
  networkHandler,
  http.get('/api/health', () => HttpResponse.json({ status: 'ok' })),
  ...catalogHandlers,
  ...nftDetailHandlers,
  ...cartHandlers,
  ...authHandlers,
  ...favoritesHandlers,
  ...profileHandlers,
  ...walletHandlers,
  ...checkoutHandlers,
  ...realtimeHandlers,
]
