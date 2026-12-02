import { z } from 'zod'
import {
  CATALOG_PAGE_SIZE,
  catalogSorts,
  catalogTabs,
  collectionSlugs,
  networkSlugs,
  type CatalogQuery,
  type CollectionSlug,
  type NetworkSlug,
} from '@/shared/api/contracts/nft'

/**
 * Estado do catálogo na URL (sobrevive a refresh e ao voltar/avançar do navegador).
 * Chaves em português porque aparecem para o usuário: /?busca=ape&colecoes=musica,jogos&pagina=2
 * Valores inválidos na URL caem no padrão em vez de quebrar a página.
 */
const listParam = z.string().optional().catch(undefined)
const priceParam = z.number().nonnegative().optional().catch(undefined)

export const catalogSearchSchema = z.object({
  busca: z
    .preprocess((value) => (typeof value === 'number' ? String(value) : value), z.string().trim().max(80))
    .optional()
    .catch(undefined),
  colecoes: listParam,
  redes: listParam,
  precoMin: priceParam,
  precoMax: priceParam,
  aba: z.enum(catalogTabs).default('todos').catch('todos'),
  ordem: z.enum(catalogSorts).default('recentes').catch('recentes'),
  pagina: z.number().int().min(1).default(1).catch(1),
})

export type CatalogSearch = z.infer<typeof catalogSearchSchema>

/** Valores padrão: ficam fora da URL para ela continuar curta. */
export const catalogSearchDefaults = {
  aba: 'todos',
  ordem: 'recentes',
  pagina: 1,
} as const satisfies Partial<CatalogSearch>

function parseList<const T extends readonly string[]>(value: string | undefined, allowed: T) {
  if (!value) return []
  const known = new Set<string>(allowed)
  return [...new Set(value.split(','))].filter((item): item is T[number] => known.has(item))
}

export function serializeList(values: readonly string[]): string | undefined {
  return values.length > 0 ? values.join(',') : undefined
}

export function selectedCollections(search: CatalogSearch): CollectionSlug[] {
  return parseList(search.colecoes, collectionSlugs)
}

export function selectedNetworks(search: CatalogSearch): NetworkSlug[] {
  return parseList(search.redes, networkSlugs)
}

/** Converte o estado da URL na consulta enviada à API (e usada como chave de cache). */
export function toCatalogQuery(search: CatalogSearch): CatalogQuery {
  return {
    q: search.busca || undefined,
    collections: selectedCollections(search),
    networks: selectedNetworks(search),
    minPrice: search.precoMin !== undefined ? String(search.precoMin) : undefined,
    maxPrice: search.precoMax !== undefined ? String(search.precoMax) : undefined,
    tab: search.aba,
    sort: search.ordem,
    page: search.pagina,
    perPage: CATALOG_PAGE_SIZE,
  }
}
