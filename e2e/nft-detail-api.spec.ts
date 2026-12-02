import { expect, openApp, test } from './fixtures'

/** Contrato de GET /api/nfts/:id respondido pelo MSW. */
test.describe('API do detalhe (MSW)', () => {
  test('devolve o NFT com edições, galeria e avaliações', async ({ page }) => {
    await openApp(page)

    const body = await page.evaluate(async () => {
      const response = await fetch('/api/nfts/emerald-ape-042')
      return { status: response.status, data: await response.json() }
    })

    expect(body.status).toBe(200)
    expect(body.data.name).toBe('Emerald Ape #042')
    expect(body.data.priceEth).toBe('1.19')
    expect(body.data.editions.length).toBeGreaterThan(0)
    expect(body.data.editions[0].priceEth).toBe(body.data.priceEth)
    expect(body.data.gallery[0]).toEqual(body.data.image)
    expect(body.data.rating).toEqual({ average: 4.8, count: 19 })
    expect(body.data.contract.address).toMatch(/^0x[0-9a-f]{40}$/)
  })

  test('mesmo id, mesmos dados (determinístico entre recargas)', async ({ page }) => {
    await openApp(page)
    const first = await page.evaluate(async () => (await fetch('/api/nfts/golden-beat-207')).json())
    // Recarrega e espera o app subir de novo: antes disso o MSW ainda não intercepta o fetch
    await page.reload()
    await expect(page.locator('#conteudo')).toBeAttached()
    const second = await page.evaluate(async () =>
      (await fetch('/api/nfts/golden-beat-207')).json(),
    )
    expect(second).toEqual(first)
  })

  test('id inexistente responde 404 no formato do contrato', async ({ page }) => {
    await openApp(page)

    const body = await page.evaluate(async () => {
      const response = await fetch('/api/nfts/nao-existe-999')
      return { status: response.status, data: await response.json() }
    })

    expect(body.status).toBe(404)
    expect(body.data.error.code).toBe('not_found')
  })

  test('destaques continuam respondendo (rota /featured não vira um id)', async ({ page }) => {
    await openApp(page)
    const status = await page.evaluate(async () => (await fetch('/api/nfts/featured')).status)
    expect(status).toBe(200)
  })
})
