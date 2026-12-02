import type { CatalogSort, CatalogTab, Rarity } from '@/shared/api/contracts/nft'

export const catalogTabLabels: Record<CatalogTab, string> = {
  todos: 'Todos',
  novos: 'Novos lançamentos',
  'em-alta': 'Em alta',
}

export const catalogSortLabels: Record<CatalogSort, string> = {
  recentes: 'Listados recentemente',
  'preco-asc': 'Menor preço',
  'preco-desc': 'Maior preço',
  'nome-asc': 'Nome (A–Z)',
  'nome-desc': 'Nome (Z–A)',
}

/** Raridades que ganham selo no card (as comuns não têm selo) */
export const rarityBadgeLabels: Partial<Record<Rarity, string>> = {
  raro: 'Raro',
  lendario: 'Lendário',
}
