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

    expect(result.empty).toMatchObject({ items: [], itemCount: 0, subtotalEth: '0', totalEth: '0' })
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

/** Cotação, alteração, remoção, cupom e mudanças de preço/estoque. */
test.describe('API do carrinho: cotação e cupom (MSW)', () => {
  async function api(
    page: import('@playwright/test').Page,
    path: string,
    method = 'GET',
    body?: unknown,
  ) {
    return page.evaluate(
      async ({ path, method, body }) => {
        const response = await fetch(path, {
          method,
          headers: { 'Content-Type': 'application/json', 'X-Guest-Id': 'cotacao' },
          body: body === undefined ? undefined : JSON.stringify(body),
        })
        const text = await response.text()
        return { status: response.status, body: text ? JSON.parse(text) : null }
      },
      { path, method, body },
    )
  }

  test('totais, alteração de quantidade e remoção', async ({ page }) => {
    await openApp(page)
    const detail = (await api(page, '/api/nfts/golden-beat-207')).body
    const edition = detail.editions.find((item: { available: number }) => item.available > 1)

    const added = await api(page, '/api/cart/items', 'POST', {
      nftId: detail.id,
      editionId: edition.id,
      quantity: 1,
    })
    expect(added.body).toMatchObject({ networkFeeEth: '0.016', discountEth: '0', hasIssues: false })
    const itemId = added.body.items[0].id

    const updated = await api(page, `/api/cart/items/${encodeURIComponent(itemId)}`, 'PATCH', {
      quantity: 2,
    })
    expect(updated.body.items[0].quantity).toBe(2)
    expect(updated.body.itemCount).toBe(2)

    const tooMany = await api(page, `/api/cart/items/${encodeURIComponent(itemId)}`, 'PATCH', {
      quantity: edition.available + 1,
    })
    expect(tooMany.status).toBe(409)

    const removed = await api(page, `/api/cart/items/${encodeURIComponent(itemId)}`, 'DELETE')
    expect(removed.body).toMatchObject({ items: [], itemCount: 0, totalEth: '0' })
  })

  test('cupom válido, inválido, expirado e remoção', async ({ page }) => {
    await openApp(page)
    const detail = (await api(page, '/api/nfts/emerald-ape-042')).body
    await api(page, '/api/cart/items', 'POST', {
      nftId: detail.id,
      editionId: detail.editions[0].id,
      quantity: 1,
    })

    const invalid = await api(page, '/api/cart/coupon', 'PUT', { code: 'NAOEXISTE' })
    expect(invalid.status).toBe(422)
    expect(invalid.body.error.fields.code).toContain('inválido')

    const expired = await api(page, '/api/cart/coupon', 'PUT', { code: 'bemvindo' })
    expect(expired.status).toBe(422)
    expect(expired.body.error.fields.code).toBe('Este cupom expirou.')

    const applied = await api(page, '/api/cart/coupon', 'PUT', { code: 'kurio10' })
    expect(applied.status).toBe(200)
    expect(applied.body.coupon).toMatchObject({ code: 'KURIO10', applicable: true })
    // 10% de 1.19 = 0.119; total = 1.19 - 0.119 + 0.016
    expect(applied.body.discountEth).toBe('0.119')
    expect(applied.body.totalEth).toBe('1.087')

    const removed = await api(page, '/api/cart/coupon', 'DELETE')
    expect(removed.body).toMatchObject({ coupon: null, discountEth: '0' })
  })

  test('mudança de preço e de estoque viram avisos até o usuário resolver', async ({ page }) => {
    await openApp(page)
    const detail = (await api(page, '/api/nfts/emerald-ape-042')).body
    const edition = detail.editions[0]
    await api(page, '/api/cart/items', 'POST', {
      nftId: detail.id,
      editionId: edition.id,
      quantity: 1,
    })

    await page.evaluate(
      ({ nftId, editionId }) =>
        window.__KURIO_MOCKS__?.updateNft(nftId, { editionId, priceEth: '1.5' }),
      { nftId: detail.id, editionId: edition.id },
    )
    const changed = (await api(page, '/api/cart')).body
    expect(changed.hasIssues).toBe(true)
    expect(changed.items[0].issue).toEqual({
      kind: 'price_changed',
      previousPriceEth: edition.priceEth,
    })
    expect(changed.items[0].unitPriceEth).toBe('1.5')

    const acknowledged = (await api(page, '/api/cart/acknowledge', 'POST')).body
    expect(acknowledged.hasIssues).toBe(false)

    await page.evaluate(
      ({ nftId, editionId }) =>
        window.__KURIO_MOCKS__?.updateNft(nftId, { editionId, available: 0 }),
      { nftId: detail.id, editionId: edition.id },
    )
    const soldOut = (await api(page, '/api/cart')).body
    expect(soldOut.items[0].issue).toEqual({ kind: 'sold_out' })
    // Item esgotado não entra no valor do pedido
    expect(soldOut.totalEth).toBe('0')
  })
})
