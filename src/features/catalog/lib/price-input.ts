export const PRICE_STEP = 0.01

export function floorPrice(value: number) {
  return Math.floor(value * 100) / 100
}

export function ceilPrice(value: number) {
  return Math.ceil(value * 100) / 100
}

export function formatPriceInput(value: number) {
  return value.toFixed(2)
}

export function parsePriceInput(text: string): number | null {
  const normalized = text.trim().replace(',', '.')
  if (normalized === '') return null
  if (!/^\d+(\.\d{0,2})?$/.test(normalized)) return Number.NaN
  return Number(normalized)
}
