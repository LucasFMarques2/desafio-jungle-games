import { expect, openApp, test } from './fixtures'

/** Contrato de /api/cart (etapa 2: consultar e adicionar). */
test.describe('API do carrinho (MSW)', () => {
  test('adiciona, soma na mesma edição e respeita o estoque', async ({ page }) => {
    await openApp(page)

    const result = await page.evaluate(async () => {
      const detail = await (await fetch('/api/nfts/emerald-ape-042')).json()
      const edition = detail.editions.find((item: { available: number }) => item.available > 0)
      const post = (quantity: number, editionId = edition.id, nftId = 'emerald-ape-042') =>
        fetch('/api/cart/items', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ nftId, editionId, quantity }),
        })

      const empty = await (await fetch('/api/cart')).json()
      const first = await post(1)
      const firstBody = await first.json()
      const overLimit = await post(edition.available)
      const overLimitBody = await overLimit.json()
      const invalid = await post(0)
      const unknown = await post(1, 'x', 'nao-existe')
      const after = await (await fetch('/api/cart')).json()

      return {
        empty,
        firstStatus: first.status,
        firstBody,
        overLimitStatus: overLimit.status,
        overLimitCode: overLimitBody.error.code,
        invalidStatus: invalid.status,
        unknownStatus: unknown.status,
        after,
        unitPrice: edition.priceEth,
      }
    })

    expect(result.empty).toEqual({ items: [], itemCount: 0, subtotalEth: '0' })
    expect(result.firstStatus).toBe(201)
    expect(result.firstBody.itemCount).toBe(1)
    expect(result.firstBody.items[0].unitPriceEth).toBe(result.unitPrice)
    expect(result.overLimitStatus).toBe(409)
    expect(result.overLimitCode).toBe('availability_conflict')
    expect(result.invalidStatus).toBe(422)
    expect(result.unknownStatus).toBe(404)
    // Falhas não alteram o carrinho
    expect(result.after.itemCount).toBe(1)
  })

  test('carrinho sobrevive ao refresh', async ({ page }) => {
    await openApp(page)
    await page.evaluate(async () => {
      const detail = await (await fetch('/api/nfts/golden-beat-207')).json()
      await fetch('/api/cart/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nftId: detail.id, editionId: detail.editions[0].id, quantity: 1 }),
      })
    })

    await page.reload()
    await expect(page.locator('#conteudo')).toBeAttached()
    const count = await page.evaluate(
      async () => (await (await fetch('/api/cart')).json()).itemCount,
    )
    expect(count).toBe(1)
  })
})
