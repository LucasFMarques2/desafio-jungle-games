import { createNftFixtures, type MockNft } from '../fixtures/nfts'
import type { Order, Quote } from '@/shared/api/contracts/checkout'
import { createUserFixtures, type MockUser } from '../fixtures/users'
import { createWalletFixtures, type MockWallet } from '../fixtures/wallets'

/**
 * Banco de dados simulado, compartilhado por todos os handlers REST e pelos eventos de tempo real.
 * Fica no localStorage para sobreviver a refresh; o reset recria o cenário inicial por completo.
 *
 * As coleções entram aqui conforme cada etapa é construída.
 * Ao mudar o formato, aumente SCHEMA_VERSION: dados antigos são descartados e o seed é recriado.
 */
export const MOCK_DB_STORAGE_KEY = 'kurio:mock-db'
const SCHEMA_VERSION = 7

/** Linha do carrinho: só as referências; nome, preço e estoque vêm sempre do catálogo atual. */
export interface MockCartLine {
  id: string
  nftId: string
  editionId: string
  quantity: number
  /** Preço que o usuário viu/aceitou por último: se o atual for diferente, o carrinho avisa */
  priceSeenEth: string
}

export interface MockSession {
  token: string
  userId: string
  /** Epoch em ms. Renovado a cada requisição autenticada (expiração por inatividade). */
  expiresAt: number
}

/** Carteira "conectada" (simulação da extensão/app aprovando a conexão) */
export interface MockWalletSession {
  id: string
  walletId: string
  userId: string
  connectedAt: string
}

/** Cotação congelada por alguns minutos: o pedido só é criado se nada mudou desde então */
export interface MockQuote {
  userId: string
  /** Epoch em ms */
  expiresAt: number
  /** Itens, cupom e totais no formato do carrinho: comparado com o carrinho atual ao confirmar */
  signature: string
  quote: Quote
}

export interface MockOrder {
  userId: string
  idempotencyKey: string
  /** Corpo da criação: mesma chave com outro corpo = 409 */
  requestSignature: string
  /** O pagamento "liquida" depois deste instante (epoch em ms) */
  settleAt: number
  outcome: 'confirmed' | 'refused'
  order: Order
}

export interface MockDb {
  schemaVersion: number
  nfts: MockNft[]
  users: MockUser[]
  sessions: MockSession[]
  /** Carrinhos por dono: "user:<id>" ou "guest:<id do visitante>" */
  carts: Record<string, MockCartLine[]>
  /** Cupom aplicado por dono do carrinho */
  cartCoupons: Record<string, string>
  /** Favoritos por id de usuário */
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

function save(db: MockDb) {
  try {
    window.localStorage.setItem(MOCK_DB_STORAGE_KEY, JSON.stringify(db))
  } catch {
    // Armazenamento indisponível: o banco vale só enquanto a página estiver aberta
  }
}

export function getDb(): MockDb {
  current ??= load() ?? createSeedDb()
  return current
}

/** Toda escrita passa por aqui: altera e persiste de uma vez. */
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
