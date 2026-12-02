import { http, HttpResponse, type DefaultBodyType, type PathParams } from 'msw'
import type { ApiErrorBody } from '@/shared/api/errors'
import {
  catalogApiParamsSchema,
  collectionLabels,
  collectionSlugs,
  networkSlugs,
  type CatalogResponse,
  type CollectionSlug,
  type FeaturedResponse,
  type NetworkSlug,
} from '@/shared/api/contracts/nft'
import { compareEth } from '@/shared/lib/money/eth'
import { apiError } from './responses'
import { getMockConfig } from '../config'
import { getDb } from '../db/store'
import { CATALOG_REFERENCE_DATE, toNftSummary, type MockNft } from '../fixtures/nfts'

/** Corpo possível das respostas: os dados do contrato ou o erro padrão da API. */
type Body<T> = T | ApiErrorBody

const NEW_RELEASE_WINDOW_MS = 30 * 24 * 60 * 60 * 1000

function normalize(text: string) {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
}

type Filters = {
  q?: string
  collections: CollectionSlug[]
  networks: NetworkSlug[]
  minPrice?: string
  maxPrice?: string
  tab: 'todos' | 'novos' | 'em-alta'
}

function matches(nft: MockNft, filters: Filters, ignore?: 'collections' | 'networks') {
  if (filters.q) {
    const haystack = normalize(`${nft.name} ${nft.tokenId} ${collectionLabels[nft.collection]}`)
    if (!haystack.includes(normalize(filters.q))) return false
  }
  if (filters.tab === 'novos' && Date.parse(nft.listedAt) < CATALOG_REFERENCE_DATE - NEW_RELEASE_WINDOW_MS) {
    return false
  }
  if (filters.tab === 'em-alta' && !nft.trending) return false
  if (ignore !== 'collections' && filters.collections.length && !filters.collections.includes(nft.collection)) {
    return false
  }
  if (ignore !== 'networks' && filters.networks.length && !filters.networks.includes(nft.network)) {
    return false
  }
  if (filters.minPrice !== undefined && compareEth(nft.priceEth, filters.minPrice) < 0) return false
  if (filters.maxPrice !== undefined && compareEth(nft.priceEth, filters.maxPrice) > 0) return false
  return true
}

function countBy<K extends string>(items: MockNft[], keys: readonly K[], getKey: (nft: MockNft) => K) {
  const counts = Object.fromEntries(keys.map((key) => [key, 0])) as Record<K, number>
  for (const item of items) counts[getKey(item)] += 1
  return counts
}

const byName = (a: MockNft, b: MockNft) => a.name.localeCompare(b.name, 'pt-BR')

const sorters = {
  recentes: (a: MockNft, b: MockNft) => Date.parse(b.listedAt) - Date.parse(a.listedAt),
  'preco-asc': (a: MockNft, b: MockNft) => compareEth(a.priceEth, b.priceEth) || byName(a, b),
  'preco-desc': (a: MockNft, b: MockNft) => compareEth(b.priceEth, a.priceEth) || byName(a, b),
  'nome-asc': byName,
  'nome-desc': (a: MockNft, b: MockNft) => byName(b, a),
}

function findNft(id: string) {
  return getDb().nfts.find((nft) => nft.id === id)
}

export const catalogHandlers = [
  http.get<PathParams, DefaultBodyType, Body<FeaturedResponse>>('/api/nfts/featured', () => {
    const hero = ['emerald-ape-042', 'golden-beat-207', 'neon-vessel-552']
      .map(findNft)
      .filter((nft): nft is MockNft => nft !== undefined)
    const spotlight = findNft('sage-nomad-009')

    if (!spotlight || hero.length === 0) {
      return apiError('not_found', 'Destaques indisponíveis.')
    }

    return HttpResponse.json<FeaturedResponse>({
      hero: hero.map(toNftSummary),
      spotlight: toNftSummary(spotlight),
    })
  }),

  http.get<PathParams, DefaultBodyType, Body<CatalogResponse>>('/api/nfts', ({ request }) => {
    const searchParams = Object.fromEntries(new URL(request.url).searchParams)
    const parsed = catalogApiParamsSchema.safeParse(searchParams)

    if (!parsed.success) {
      const fields = Object.fromEntries(
        parsed.error.issues.map((issue) => [issue.path.join('.') || 'query', issue.message]),
      )
      return apiError('validation_error', 'Parâmetros de busca inválidos.', fields)
    }

    const params = parsed.data
    const all = getMockConfig().scenario === 'catalog-empty' ? [] : getDb().nfts

    const filtered = all.filter((nft) => matches(nft, params)).sort(sorters[params.sort])
    const total = filtered.length
    const totalPages = Math.max(1, Math.ceil(total / params.perPage))
    const start = (params.page - 1) * params.perPage

    const prices = getDb().nfts.map((nft) => nft.priceEth).sort(compareEth)

    return HttpResponse.json<CatalogResponse>({
      items: filtered.slice(start, start + params.perPage).map(toNftSummary),
      page: params.page,
      perPage: params.perPage,
      total,
      totalPages,
      facets: {
        collections: countBy(
          all.filter((nft) => matches(nft, params, 'collections')),
          collectionSlugs,
          (nft) => nft.collection,
        ),
        networks: countBy(
          all.filter((nft) => matches(nft, params, 'networks')),
          networkSlugs,
          (nft) => nft.network,
        ),
        priceRange: { min: prices[0] ?? '0', max: prices.at(-1) ?? '0' },
      },
    })
  }),
]
