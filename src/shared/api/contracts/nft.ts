import { z } from 'zod'
import { ethAmountSchema } from '@/shared/lib/money/eth'

/**
 * Contrato REST de NFTs (documentado no ARCHITECTURE.md).
 * Compartilhado entre catálogo, detalhe e carrinho, e reutilizado pelos mocks (MSW).
 */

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

/** A interface escolhe a variante pelo srcset; a API só informa as larguras disponíveis. */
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
  /** Menor preço entre as edições disponíveis */
  priceEth: ethAmountSchema,
  /** Preço anterior, quando o NFT está com desconto */
  previousPriceEth: ethAmountSchema.nullable(),
  image: nftImageSchema,
  rarity: z.enum(rarityLevels),
  listedAt: z.iso.datetime(),
  trending: z.boolean(),
  /** Soma das unidades disponíveis em todas as edições */
  available: z.number().int().nonnegative(),
  /** Aumenta a cada mudança de preço/estoque (usado pelo tempo real) */
  version: z.number().int().positive(),
})
export type NftSummary = z.infer<typeof nftSummarySchema>

/* ---------------- Catálogo: GET /api/nfts ---------------- */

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

/** Consulta do catálogo já normalizada (o que a interface envia e a chave do cache usa). */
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

/** Lista separada por vírgula na querystring ("arte-digital,musica"). */
function csvOf<const T extends readonly [string, ...string[]]>(values: T) {
  return z
    .string()
    .optional()
    .transform((value) => (value ? value.split(',').filter(Boolean) : []))
    .pipe(z.array(z.enum(values)))
}

/** Querystring aceita por GET /api/nfts. Valores inválidos geram 422 (validation_error). */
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
    /** Quantos NFTs cada opção teria com os demais filtros aplicados */
    collections: z.record(z.enum(collectionSlugs), z.number().int().nonnegative()),
    networks: z.record(z.enum(networkSlugs), z.number().int().nonnegative()),
    /** Limites de preço do catálogo inteiro (escala do slider) */
    priceRange: z.object({ min: ethAmountSchema, max: ethAmountSchema }),
  }),
})
export type CatalogResponse = z.infer<typeof catalogResponseSchema>

/* ---------------- Destaques: GET /api/nfts/featured ---------------- */

export const featuredResponseSchema = z.object({
  /** Slides do carrossel do topo */
  hero: z.array(nftSummarySchema).min(1),
  /** Card "NFT em destaque" da lateral */
  spotlight: nftSummarySchema,
})
export type FeaturedResponse = z.infer<typeof featuredResponseSchema>

/* ---------------- Detalhe: GET /api/nfts/:id ---------------- */

export const nftEditionSchema = z.object({
  id: z.string(),
  /** Rótulo exibido: "1/10", "1/50", "Aberta" */
  label: z.string(),
  /** Tiragem total; null = edição aberta (sem limite de tiragem) */
  supply: z.number().int().positive().nullable(),
  priceEth: ethAmountSchema,
  /** Unidades à venda agora: é o limite da quantidade no carrinho */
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
  /** Resumo curto ("Sobre este NFT") */
  description: z.string(),
  /** Texto longo da aba "Detalhes do NFT", em parágrafos */
  story: z.array(z.string()).min(1),
  attributes: z.array(z.string()),
  creator: z.object({ name: z.string() }),
  /** Direitos autorais do criador nas vendas secundárias, em % */
  royaltyPercent: z.number().nonnegative(),
  contract: z.object({ address: z.string(), standard: z.enum(['ERC-721', 'ERC-1155']) }),
  /** Galeria: a primeira imagem é a arte principal */
  gallery: z.array(nftImageSchema).min(1),
  editions: z.array(nftEditionSchema).min(1),
  rating: z.object({
    average: z.number().min(0).max(5),
    count: z.number().int().nonnegative(),
  }),
  /** Avaliações mais recentes (a contagem total fica em rating.count) */
  reviews: z.array(nftReviewSchema),
})
export type NftDetail = z.infer<typeof nftDetailSchema>
