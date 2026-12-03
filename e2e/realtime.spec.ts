import type { Page } from '@playwright/test'
import { expect, openApp, test } from './fixtures'

/** Credenciais fictícias do seed (README) */
const DEMO = { email: 'demo@kurio.dev', password: 'Kurio2026' }
const NFT = 'emerald-ape-042'

/** O detalhe tem o preço duas vezes (layout desktop e mobile): só conta o visível. */
function price(page: Page, text: string) {
  return page.getByText(text).filter({ visible: true }).first()
}

async function waitConnected(page: Page) {
  await expect
    .poll(() => page.evaluate(() => window.__KURIO_MOCKS__?.realtime.connectedClients ?? 0))
    .toBeGreaterThan(0)
}

async function login(page: Page) {
  await openApp(page)
  return page.evaluate(async (credentials) => {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    })
    const { token } = (await response.json()) as { token: string }
    window.localStorage.setItem('kurio:session-token', token)
    return token
  }, DEMO)
}

/** Evento no formato do contrato, a partir do detalhe atual (para controlar versão e id). */
async function buildEvent(
  page: Page,
  overrides: { eventId: string; version: number; price: string },
) {
  return page.evaluate(
    async ({ nftId, overrides }) => {
      const detail = await (await fetch(`/api/nfts/${nftId}`)).json()
      type Edition = { id: string; priceEth: string; available: number }
      return {
        eventId: overrides.eventId,
        nftId,
        version: overrides.version,
        priceEth: overrides.price,
        previousPriceEth: null,
        available: detail.available,
        editions: (detail.editions as Edition[]).map((edition, index) => ({
          id: edition.id,
          priceEth: index === 0 ? overrides.price : edition.priceEth,
          available: edition.available,
        })),
      }
    },
    { nftId: NFT, overrides },
  )
}

async function currentVersion(page: Page) {
  return page.evaluate(
    async (nftId) => (await (await fetch(`/api/nfts/${nftId}`)).json()).version as number,
    NFT,
  )
}

test.describe('Tempo real', () => {
  test('mudança de preço aparece no detalhe sem recarregar', async ({ page }) => {
    await openApp(page, `/nft/${NFT}`)
    await waitConnected(page)
    await expect(price(page, '1.19 ETH')).toBeVisible()

    await page.evaluate(
      (nftId) => window.__KURIO_MOCKS__?.updateNft(nftId, { priceEth: '2.5' }),
      NFT,
    )
    await expect(price(page, '2.50 ETH')).toBeVisible()
  })

  test('eventos repetidos ou antigos são ignorados', async ({ page }) => {
    await openApp(page, `/nft/${NFT}`)
    await waitConnected(page)
    await expect(price(page, '1.19 ETH')).toBeVisible()
    const version = await currentVersion(page)

    const newer = await buildEvent(page, { eventId: 'evt-1', version: version + 5, price: '3.33' })
    await page.evaluate(
      (event) => window.__KURIO_MOCKS__?.realtime.emit('nft.updated', event),
      newer,
    )
    await expect(price(page, '3.33 ETH')).toBeVisible()

    // Mesmo id (duplicado) com outro preço: descartado
    const duplicate = await buildEvent(page, {
      eventId: 'evt-1',
      version: version + 6,
      price: '4.44',
    })
    // Versão antiga com id novo (chegou atrasado): descartado
    const stale = await buildEvent(page, { eventId: 'evt-2', version: version + 2, price: '5.55' })
    await page.evaluate(
      ([first, second]) => {
        window.__KURIO_MOCKS__?.realtime.emit('nft.updated', first)
        window.__KURIO_MOCKS__?.realtime.emit('nft.updated', second)
      },
      [duplicate, stale],
    )
    await page.waitForTimeout(500)
    await expect(price(page, '3.33 ETH')).toBeVisible()
    await expect(page.getByText('4.44 ETH')).toHaveCount(0)
    await expect(page.getByText('5.55 ETH')).toHaveCount(0)
  })

  test('preço muda durante o pagamento: aviso e confirmação bloqueada', async ({ page }) => {
    const token = await login(page)
    const editionId = await page.evaluate(
      async ({ nftId, token }) => {
        const detail = await (await fetch(`/api/nfts/${nftId}`)).json()
        await fetch('/api/cart/items', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ nftId, editionId: detail.editions[0].id, quantity: 1 }),
        })
        return detail.editions[0].id as string
      },
      { nftId: NFT, token },
    )
    await openApp(page, '/pagamento')
    await waitConnected(page)
    const confirm = page.getByRole('button', { name: 'Confirmar compra' })
    await expect(confirm).toBeEnabled()

    await page.evaluate(
      ({ nftId, editionId }) =>
        window.__KURIO_MOCKS__?.updateNft(nftId, { editionId, priceEth: '6.66' }),
      { nftId: NFT, editionId },
    )
    await expect(page.getByText(/mudaram de preço ou estoque/)).toBeVisible()
    await expect(confirm).toBeDisabled()
    await expect(page.getByText(/O preço de Emerald Ape #042 mudou/)).toBeVisible()
  })

  test('ao reconectar, busca de novo o que está na tela', async ({ page }) => {
    await openApp(page, `/nft/${NFT}`)
    await waitConnected(page)
    await expect(price(page, '1.19 ETH')).toBeVisible()

    const refetch = page.waitForRequest((request) => request.url().endsWith(`/api/nfts/${NFT}`))
    await page.evaluate(() => window.__KURIO_MOCKS__?.realtime.disconnectAll())
    await refetch
    await waitConnected(page)
  })

  test('a conexão segue a conta: entrar liga, sair desliga os eventos privados', async ({
    page,
  }) => {
    await login(page)
    await openApp(page, '/perfil')
    await expect
      .poll(() => page.evaluate(() => window.__KURIO_MOCKS__?.realtime.clientsForUser('u-demo')))
      .toBeGreaterThan(0)

    await page.getByRole('button', { name: 'Sair' }).click()
    await expect
      .poll(() => page.evaluate(() => window.__KURIO_MOCKS__?.realtime.clientsForUser('u-demo')))
      .toBe(0)
    await expect
      .poll(() => page.evaluate(() => window.__KURIO_MOCKS__?.realtime.clientsForUser(null)))
      .toBeGreaterThan(0)
  })
})
