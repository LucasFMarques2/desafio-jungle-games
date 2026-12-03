import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { useSession } from '@/features/auth/hooks/use-auth'
import { cartKeys } from '@/features/cart/api/cart-queries'
import { catalogKeys } from '@/features/catalog/api/catalog-queries'
import { nftDetailKeys } from '@/features/nft-detail/api/nft-detail-queries'
import { ordersKeys } from '@/features/orders/api/orders-queries'
import type { Cart } from '@/shared/api/contracts/cart'
import type { CatalogResponse, FeaturedResponse, NftDetail } from '@/shared/api/contracts/nft'
import {
  nftUpdatedEventSchema,
  orderUpdatedEventSchema,
  REALTIME_EVENTS,
} from '@/shared/api/contracts/realtime'
import { getSocket } from '@/shared/lib/realtime/socket'
import { getSessionToken } from '@/shared/lib/session/session-store'
import { showToast } from '@/shared/lib/toast'
import { applyToCatalog, applyToDetail, applyToFeatured } from '../model/apply-nft-event'
import { createSeenEvents } from '../model/seen-events'

/**
 * Liga o Socket.IO ao cache:
 * - nft.updated: atualiza detalhe, catálogo e destaques na hora (só versão mais nova);
 *   se o NFT está no carrinho, o carrinho é recotado (aviso + checkout bloqueado até revisar);
 * - order.updated: só da conta atual; o pedido é buscado de novo (a API é a fonte da verdade);
 * - reconexão: busca de novo tudo o que está na tela (eventos perdidos enquanto estava fora);
 * - troca de conta: informa a sessão nova ao servidor e descarta o histórico de eventos.
 */
export function useRealtimeSync() {
  const queryClient = useQueryClient()
  const { user } = useSession()
  const userId = user?.id ?? null
  const userRef = useRef(userId)
  const seen = useRef(createSeenEvents())

  // Conexão e ouvintes: montados uma vez e liberados ao desmontar
  useEffect(() => {
    const socket = getSocket()
    let connectedBefore = false

    function sendSession() {
      socket.emit(REALTIME_EVENTS.session, { token: getSessionToken() })
    }

    function onConnect() {
      sendSession()
      if (connectedBefore) {
        // Reconciliação: o que mudou enquanto a conexão estava fora chega pela API
        void queryClient.invalidateQueries({ queryKey: catalogKeys.all })
        void queryClient.invalidateQueries({ queryKey: nftDetailKeys.all })
        void queryClient.invalidateQueries({ queryKey: cartKeys.all })
        void queryClient.invalidateQueries({ queryKey: ordersKeys.all })
      }
      connectedBefore = true
    }

    function onNftUpdated(payload: unknown) {
      const parsed = nftUpdatedEventSchema.safeParse(payload)
      if (!parsed.success || !seen.current.first(parsed.data.eventId)) return
      const event = parsed.data

      queryClient.setQueryData<NftDetail>(nftDetailKeys.detail(event.nftId), (detail) =>
        detail ? applyToDetail(detail, event) : detail,
      )
      queryClient.setQueriesData<CatalogResponse>({ queryKey: catalogKeys.lists() }, (page) =>
        page ? applyToCatalog(page, event) : page,
      )
      queryClient.setQueryData<FeaturedResponse>(catalogKeys.featured(), (featured) =>
        featured ? applyToFeatured(featured, event) : featured,
      )

      const cart = queryClient.getQueryData<Cart>(cartKeys.all)
      const inCart = cart?.items.find((item) => item.nftId === event.nftId)
      if (inCart) {
        void queryClient.invalidateQueries({ queryKey: cartKeys.all })
        // Na tela do pedido, a mudança de estoque costuma ser a própria compra: sem aviso
        if (window.location.pathname.startsWith('/pedido/')) return
        const edition = event.editions.find((item) => item.id === inCart.editionId)
        if (edition && edition.priceEth !== inCart.unitPriceEth) {
          showToast(`O preço de ${inCart.name} mudou. Revise o carrinho antes de pagar.`)
        } else if (edition && edition.available < inCart.quantity) {
          showToast(`O estoque de ${inCart.name} mudou. Revise o carrinho antes de pagar.`)
        }
      }
    }

    function onOrderUpdated(payload: unknown) {
      const parsed = orderUpdatedEventSchema.safeParse(payload)
      if (!parsed.success || !seen.current.first(parsed.data.eventId)) return
      const event = parsed.data
      // Defesa extra: o servidor já filtra, mas evento de outra conta nunca é aplicado
      if (event.userId !== userRef.current) return
      void queryClient.invalidateQueries({
        queryKey: ordersKeys.detail(event.userId, event.orderId),
      })
      if (event.status !== 'pending') {
        void queryClient.invalidateQueries({ queryKey: cartKeys.all })
      }
    }

    socket.on('connect', onConnect)
    socket.on(REALTIME_EVENTS.nftUpdated, onNftUpdated)
    socket.on(REALTIME_EVENTS.orderUpdated, onOrderUpdated)
    socket.connect()
    return () => {
      socket.off('connect', onConnect)
      socket.off(REALTIME_EVENTS.nftUpdated, onNftUpdated)
      socket.off(REALTIME_EVENTS.orderUpdated, onOrderUpdated)
      socket.disconnect()
    }
  }, [queryClient])

  // Troca de conta (entrar, sair, expirar): o servidor passa a mandar só os eventos da conta nova
  useEffect(() => {
    if (userRef.current === userId) return
    userRef.current = userId
    seen.current.clear()
    const socket = getSocket()
    if (socket.connected) socket.emit(REALTIME_EVENTS.session, { token: getSessionToken() })
  }, [userId])
}
