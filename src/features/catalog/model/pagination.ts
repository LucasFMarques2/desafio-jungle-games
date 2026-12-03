export type PageItem = number | 'gap'

export function paginationRange(current: number, total: number): PageItem[] {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1)

  const pages = [...new Set([1, current - 1, current, current + 1, total])]
    .filter((page) => page >= 1 && page <= total)
    .sort((a, b) => a - b)

  const items: PageItem[] = []
  pages.forEach((page, index) => {
    const previous = pages[index - 1]
    if (previous !== undefined) {
      if (page - previous === 2) items.push(previous + 1)
      else if (page - previous > 2) items.push('gap')
    }
    items.push(page)
  })
  return items
}
