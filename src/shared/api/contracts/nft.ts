import { z } from 'zod'
import { ethAmountSchema } from '@/shared/lib/money/eth'

export const collectionSlugs = [
  'arte-digital',
  'fotografia',
  'musica',
  'arte-3d',
  'colecionaveis',
  'generativa',
  'jogos',
  'assinaturas',
  'utilidade',
] as const
export type CollectionSlug = (typeof collectionSlugs)[number]

export const collectionLabels: Record<CollectionSlug, string> = {
  'arte-digital': 'Arte digital',
  fotografia: 'Fotografia',
  musica: 'Música',
  'arte-3d': 'Arte 3D',
  colecionaveis: 'Colecionáveis',
  generativa: 'Generativa',
  jogos: 'Jogos',
  assinaturas: 'Assinaturas',
  utilidade: 'Utilidade',
}

export const networkSlugs = ['ethereum', 'polygon', 'solana'] as const
export type NetworkSlug = (typeof networkSlugs)[number]

export const networkLabels: Record<NetworkSlug, string> = {
  ethereum: 'Ethereum',
  polygon: 'Polygon',
  solana: 'Solana',
}

export const rarityLevels = ['comum', 'raro', 'lendario'] as const
export type Rarity = (typeof rarityLevels)[number]

export const nftImageSchema = z.object({
  alt: z.string(),
  variants: z.array(z.object({ url: z.string(), width: z.number().int().positive() })).min(1),
})
export type NftImage = z.infer<typeof nftImageSchema>

export const nftSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  tokenId: z.string(),
  collection: z.enum(collectionSlugs),
  network: z.enum(networkSlugs),
  priceEth: ethAmountSchema,
  previousPriceEth: ethAmountSchema.nullable(),
  image: nftImageSchema,
  rarity: z.enum(rarityLevels),
  listedAt: z.iso.datetime(),
  trending: z.boolean(),
  available: z.number().int().nonnegative(),
  version: z.number().int().positive(),
})
export type NftSummary = z.infer<typeof nftSummarySchema>

export const catalogTabs = ['todos', 'novos', 'em-alta'] as const
export type CatalogTab = (typeof catalogTabs)[number]

export const catalogSorts = [
  'recentes',
  'preco-asc',
  'preco-desc',
  'nome-asc',
  'nome-desc',
] as const
export type CatalogSort = (typeof catalogSorts)[number]

export const CATALOG_PAGE_SIZE = 9

export interface CatalogQuery {
  q?: string
  collections: CollectionSlug[]
  networks: NetworkSlug[]
  minPrice?: string
  maxPrice?: string
  tab: CatalogTab
  sort: CatalogSort
  page: number
  perPage: number
}

function csvOf<const T extends readonly [string, ...string[]]>(values: T) {
  return z
    .string()
    .optional()
    .transform((value) => (value ? value.split(',').filter(Boolean) : []))
    .pipe(z.array(z.enum(values)))
}

export const catalogApiParamsSchema = z
  .object({
    q: z.string().trim().max(80).optional(),
    collections: csvOf(collectionSlugs),
    networks: csvOf(networkSlugs),
    minPrice: ethAmountSchema.optional(),
    maxPrice: ethAmountSchema.optional(),
    tab: z.enum(catalogTabs).default('todos'),
    sort: z.enum(catalogSorts).default('recentes'),
    page: z.coerce.number().int().min(1).default(1),
    perPage: z.coerce.number().int().min(1).max(48).default(CATALOG_PAGE_SIZE),
  })
  .refine(
    ({ minPrice, maxPrice }) =>
      minPrice === undefined || maxPrice === undefined || Number(minPrice) <= Number(maxPrice),
    { path: ['minPrice'], message: 'O preço mínimo não pode ser maior que o máximo.' },
  )

export const catalogResponseSchema = z.object({
  items: z.array(nftSummarySchema),
  page: z.number().int().min(1),
  perPage: z.number().int().min(1),
  total: z.number().int().nonnegative(),
  totalPages: z.number().int().min(1),
  facets: z.object({
    collections: z.record(z.enum(collectionSlugs), z.number().int().nonnegative()),
    networks: z.record(z.enum(networkSlugs), z.number().int().nonnegative()),
    priceRange: z.object({ min: ethAmountSchema, max: ethAmountSchema }),
  }),
})
export type CatalogResponse = z.infer<typeof catalogResponseSchema>

export const featuredResponseSchema = z.object({
  hero: z.array(nftSummarySchema).min(1),
  spotlight: nftSummarySchema,
})
export type FeaturedResponse = z.infer<typeof featuredResponseSchema>

export const nftEditionSchema = z.object({
  id: z.string(),
  label: z.string(),
  supply: z.number().int().positive().nullable(),
  priceEth: ethAmountSchema,
  available: z.number().int().nonnegative(),
})
export type NftEdition = z.infer<typeof nftEditionSchema>

export const nftReviewSchema = z.object({
  id: z.string(),
  author: z.string(),
  rating: z.number().int().min(1).max(5),
  comment: z.string(),
  createdAt: z.iso.datetime(),
})
export type NftReview = z.infer<typeof nftReviewSchema>

export const nftDetailSchema = nftSummarySchema.extend({
  description: z.string(),
  story: z.array(z.string()).min(1),
  attributes: z.array(z.string()),
  creator: z.object({ name: z.string() }),
  royaltyPercent: z.number().nonnegative(),
  contract: z.object({ address: z.string(), standard: z.enum(['ERC-721', 'ERC-1155']) }),
  gallery: z.array(nftImageSchema).min(1),
  editions: z.array(nftEditionSchema).min(1),
  rating: z.object({
    average: z.number().min(0).max(5),
    count: z.number().int().nonnegative(),
  }),
  reviews: z.array(nftReviewSchema),
})
export type NftDetail = z.infer<typeof nftDetailSchema>
