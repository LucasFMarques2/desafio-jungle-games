import { expect, openApp, test } from './fixtures'

/**
 * Contrato de GET /api/nfts respondido pelo MSW.
 * Os testes de interface do catálogo (etapa 1.2) cobrem o mesmo fluxo pela tela.
 */
test.describe('API do catálogo (MSW)', () => {
  test('pagina, filtra, ordena e valida parâmetros', async ({ page }) => {
    await openApp(page)

    const result = await page.evaluate(async () => {
      const get = async (query: string) => (await fetch(`/api/nfts?${query}`)).json()
      return {
        first: await get(''),
        second: await get('page=2'),
        filtered: await get('collections=arte-digital,musica,jogos&networks=ethereum&sort=preco-asc&perPage=48'),
        featured: await (await fetch('/api/nfts/featured')).json(),
        invalidStatus: (await fetch('/api/nfts?minPrice=5&maxPrice=1')).status,
      }
    })

    expect(result.first.total).toBe(36)
    expect(result.first.totalPages).toBe(4)
    expect(result.first.items).toHaveLength(9)
    expect(result.first.items[0].name).toBe('Emerald Ape #042')
    expect(result.second.items[0].id).not.toBe(result.first.items[0].id)

    const filtered = result.filtered.items as Array<{ collection: string; network: string; priceEth: string }>
    expect(filtered.length).toBeGreaterThan(0)
    for (const item of filtered) {
      expect(['arte-digital', 'musica', 'jogos']).toContain(item.collection)
      expect(item.network).toBe('ethereum')
    }
    const prices = filtered.map((item) => Number(item.priceEth))
    expect(prices).toEqual([...prices].sort((a, b) => a - b))

    expect(result.featured.hero.length).toBeGreaterThan(0)
    expect(result.featured.spotlight.name).toBe('Sage Nomad #009')
    expect(result.invalidStatus).toBe(422)
  })

  test.describe('com o cenário "catálogo vazio"', () => {
    test.use({ mockConfig: { scenario: 'catalog-empty' } })

    test('devolve lista vazia', async ({ page }) => {
      await openApp(page)
      const body = await page.evaluate(async () => (await fetch('/api/nfts')).json())
      expect(body.total).toBe(0)
      expect(body.items).toHaveLength(0)
    })
  })
})
