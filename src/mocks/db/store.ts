import { createNftFixtures, type MockNft } from '../fixtures/nfts'
import type { Order, Quote } from '@/shared/api/contracts/checkout'
import { createUserFixtures, type MockUser } from '../fixtures/users'
import { createWalletFixtures, type MockWallet } from '../fixtures/wallets'

export const MOCK_DB_STORAGE_KEY = 'kurio:mock-db'
const SCHEMA_VERSION = 8

export interface MockCartLine {
  id: string
  nftId: string
  editionId: string
  quantity: number
  priceSeenEth: string
}

export interface MockSession {
  token: string
  userId: string
  expiresAt: number
}

export interface MockWalletSession {
  id: string
  walletId: string
  userId: string
  connectedAt: string
}

export interface MockQuote {
  userId: string
  expiresAt: number
  signature: string
  quote: Quote
}

export interface MockOrder {
  userId: string
  idempotencyKey: string
  requestSignature: string
  settleAt: number
  outcome: 'confirmed' | 'refused'
  order: Order
}

export interface MockDb {
  schemaVersion: number
  nfts: MockNft[]
  users: MockUser[]
  sessions: MockSession[]
  carts: Record<string, MockCartLine[]>
  cartCoupons: Record<string, string>
  favorites: Record<string, string[]>
  wallets: MockWallet[]
  walletSessions: MockWalletSession[]
  quotes: MockQuote[]
  orders: MockOrder[]
}

function createSeedDb(): MockDb {
  return {
    schemaVersion: SCHEMA_VERSION,
    nfts: createNftFixtures(),
    users: createUserFixtures(),
    sessions: [],
    carts: {},
    cartCoupons: {},
    favorites: {},
    wallets: createWalletFixtures(),
    walletSessions: [],
    quotes: [],
    orders: [],
  }
}

let current: MockDb | null = null

function load(): MockDb | null {
  try {
    const raw = window.localStorage.getItem(MOCK_DB_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<MockDb>
    return parsed.schemaVersion === SCHEMA_VERSION ? (parsed as MockDb) : null
  } catch {
    return null
  }
}

function save(db: MockDb): boolean {
  try {
    window.localStorage.setItem(MOCK_DB_STORAGE_KEY, JSON.stringify(db))
    return true
  } catch {
    return false
  }
}

export function getDb(): MockDb {
  current ??= load() ?? createSeedDb()
  return current
}

export function updateDb<T>(mutate: (db: MockDb) => T): T {
  const db = getDb()
  const result = mutate(db)
  save(db)
  return result
}

export function resetDb() {
  current = createSeedDb()
  save(current)
}
