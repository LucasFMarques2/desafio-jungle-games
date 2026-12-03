const ratingFormat = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

/** Nota com vírgula, como se lê em português: 4.8 → "4,8" */
export function formatRating(value: number) {
  return ratingFormat.format(value)
}
