import Decimal from 'decimal.js'
import { z } from 'zod'

/**
 * Valores em ETH trafegam como strings decimais (ex.: "1.19") e nunca viram `number`:
 * toda conta passa pelo Decimal para não perder precisão (0.1 + 0.2 = 0.3, não 0.30000000000000004).
 */
export type EthAmount = string

const ETH_DECIMALS = 18
const ETH_PATTERN = /^\d+(\.\d{1,18})?$/

const EthDecimal = Decimal.clone({ precision: 64, rounding: Decimal.ROUND_HALF_UP })

export const ethAmountSchema = z.string().regex(ETH_PATTERN, 'Valor em ETH inválido.')

export const quantitySchema = z.number().int().nonnegative()

function toDecimal(value: EthAmount): Decimal {
  if (!ETH_PATTERN.test(value)) throw new Error(`Valor em ETH inválido: "${value}"`)
  return new EthDecimal(value)
}

function fromDecimal(value: Decimal): EthAmount {
  return value.toDecimalPlaces(ETH_DECIMALS).toFixed()
}

function assertQuantity(quantity: number) {
  if (!Number.isInteger(quantity) || quantity < 0) {
    throw new Error(`Quantidade inválida: ${quantity}`)
  }
}

export function sumEth(values: readonly EthAmount[]): EthAmount {
  return fromDecimal(values.reduce((total, value) => total.plus(toDecimal(value)), new EthDecimal(0)))
}

export function multiplyEth(value: EthAmount, quantity: number): EthAmount {
  assertQuantity(quantity)
  return fromDecimal(toDecimal(value).times(quantity))
}

/** Subtração que nunca fica negativa (ex.: desconto maior que o subtotal). */
export function subtractEth(value: EthAmount, amount: EthAmount): EthAmount {
  return fromDecimal(EthDecimal.max(toDecimal(value).minus(toDecimal(amount)), 0))
}

/** Percentual com até 2 casas, ex.: percentOfEth("2.5", 10) → "0.25" */
export function percentOfEth(value: EthAmount, percent: number): EthAmount {
  return fromDecimal(toDecimal(value).times(percent).dividedBy(100))
}

export function compareEth(a: EthAmount, b: EthAmount): -1 | 0 | 1 {
  return toDecimal(a).comparedTo(toDecimal(b)) as -1 | 0 | 1
}

export function isSameEth(a: EthAmount, b: EthAmount): boolean {
  return compareEth(a, b) === 0
}

interface FormatEthOptions {
  minDecimals?: number
  maxDecimals?: number
  /** Mostra "ETH" depois do valor (padrão: true) */
  withUnit?: boolean
}

/** Formato do Figma: ponto decimal e unidade depois, ex.: "1.19 ETH". */
export function formatEth(value: EthAmount, options: FormatEthOptions = {}): string {
  const { minDecimals = 2, maxDecimals = 4, withUnit = true } = options
  const rounded = toDecimal(value).toDecimalPlaces(maxDecimals)
  const decimals = Math.max(rounded.decimalPlaces(), minDecimals)
  const text = rounded.toFixed(decimals)
  return withUnit ? `${text} ETH` : text
}
