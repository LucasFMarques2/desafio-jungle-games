export interface MockCoupon {
  code: string
  description: string
  kind: 'percent' | 'fixed'
  value: number | string
  minSubtotalEth: string | null
  expiresAt: string
}

export const COUPONS: MockCoupon[] = [
  {
    code: 'KURIO10',
    description: '10% de desconto',
    kind: 'percent',
    value: 10,
    minSubtotalEth: null,
    expiresAt: '2027-12-31T23:59:59.000Z',
  },
  {
    code: 'LANCAMENTO',
    description: 'Desconto do lançamento',
    kind: 'fixed',
    value: '0.1',
    minSubtotalEth: '1',
    expiresAt: '2027-12-31T23:59:59.000Z',
  },
  {
    code: 'BEMVINDO',
    description: 'Boas-vindas',
    kind: 'percent',
    value: 15,
    minSubtotalEth: null,
    expiresAt: '2025-12-31T23:59:59.000Z',
  },
]
