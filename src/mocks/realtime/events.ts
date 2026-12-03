import {
  REALTIME_EVENTS,
  type NftUpdatedEvent,
  type OrderUpdatedEvent,
} from '@/shared/api/contracts/realtime'
import type { MockOrder } from '../db/store'
import type { MockNft } from '../fixtures/nfts'
import { realtimeServer } from './server'

export function publishNftUpdated(nft: MockNft) {
  const event: NftUpdatedEvent = {
    eventId: crypto.randomUUID(),
    nftId: nft.id,
    version: nft.version,
    priceEth: nft.priceEth,
    previousPriceEth: nft.previousPriceEth,
    available: nft.available,
    editions: nft.editions.map((edition) => ({
      id: edition.id,
      priceEth: edition.priceEth,
      available: edition.available,
    })),
  }
  realtimeServer.emit(REALTIME_EVENTS.nftUpdated, event)
}

export function publishOrderUpdated(record: MockOrder) {
  const event: OrderUpdatedEvent = {
    eventId: crypto.randomUUID(),
    orderId: record.order.id,
    userId: record.userId,
    status: record.order.status,
    updatedAt: record.order.updatedAt,
  }
  realtimeServer.emitToUser(record.userId, REALTIME_EVENTS.orderUpdated, event)
}
