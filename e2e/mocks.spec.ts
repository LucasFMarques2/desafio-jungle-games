import { expect, openApp, test } from './fixtures'

test.describe('Camada de mocks', () => {
  test('responde pela API simulada e conecta o tempo real', async ({ page }) => {
    await openApp(page)

    const status = await page.evaluate(async () => (await fetch('/api/health')).status)
    expect(status).toBe(200)

    await expect
      .poll(() => page.evaluate(() => window.__KURIO_MOCKS__?.realtime.connectedClients ?? 0))
      .toBeGreaterThan(0)
  })

  test.describe('com falha 503 configurada', () => {
    test.use({ mockConfig: { failure: 'service-unavailable' } })

    test('devolve o erro no formato do contrato', async ({ page }) => {
      await openApp(page)

      const response = await page.evaluate(async () => {
        const res = await fetch('/api/health')
        return { status: res.status, body: await res.json() }
      })

      expect(response.status).toBe(503)
      expect(response.body).toMatchObject({ error: { code: 'transient_failure' } })
    })
  })
})
