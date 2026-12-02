export type PageItem = number | 'gap'

/**
 * Números exibidos na paginação: sempre a primeira, a última e as vizinhas da atual.
 * Ex.: atual 6 de 12 → [1, 'gap', 5, 6, 7, 'gap', 12]
 */
export function paginationRange(current: number, total: number): PageItem[] {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1)

  const pages = [...new Set([1, current - 1, current, current + 1, total])]
    .filter((page) => page >= 1 && page <= total)
    .sort((a, b) => a - b)

  const items: PageItem[] = []
  pages.forEach((page, index) => {
    const previous = pages[index - 1]
    if (previous !== undefined) {
      // Um buraco de uma página só vira o próprio número (mais útil que "…")
      if (page - previous === 2) items.push(previous + 1)
      else if (page - previous > 2) items.push('gap')
    }
    items.push(page)
  })
  return items
}
