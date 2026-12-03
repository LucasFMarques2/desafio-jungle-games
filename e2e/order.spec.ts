import type { Page } from '@playwright/test'
import { expect, openApp, test } from './fixtures'

/** Credenciais fictícias do seed (README) */
const DEMO = { email: 'demo@kurio.dev', password: 'Kurio2026' }

/** Compra completa pela API (login, carrinho, cotação, carteira, pedido) com o token salvo como o app faz. */
async function placeOrder(page: Page) {
  await openApp(page)
  return page.evaluate(async (credentials) => {
    const login = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    })
    const { token } = (await login.json()) as { token: string }
    window.localStorage.setItem('kurio:session-token', token)
    const call = async (path: string, method = 'GET', body?: unknown, key?: string) => {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      }
      if (key) headers['Idempotency-Key'] = key
      const response = await fetch(path, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      })
      return response.json()
    }

    const detail = await call('/api/nfts/golden-beat-207')
    const edition = (detail.editions as Array<{ id: string; available: number }>).find(
      (item) => item.available > 1,
    )!
    await call('/api/cart/items', 'POST', { nftId: detail.id, editionId: edition.id, quantity: 1 })
    const { wallets } = await call('/api/wallets')
    const wallet = wallets[0]
    const quote = await call('/api/checkout/quote', 'POST')
    const connection = await call('/api/wallet-sessions', 'POST', { walletId: wallet.id })
    const order = await call(
      '/api/orders',
      'POST',
      {
        quoteId: quote.quoteId,
        walletId: wallet.id,
        walletSessionId: connection.id,
        network: wallet.network,
        collector: {
          displayName: 'Colecionador Demo',
          username: 'colecionador',
          email: 'demo@kurio.dev',
        },
      },
      'pedido-e2e-0001',
    )
    return {
      orderId: order.id as string,
      nftId: detail.id as string,
      editionId: edition.id,
      totalEth: order.totalEth as string,
    }
  }, DEMO)
}

const receiptTitle = (page: Page) =>
  page.getByRole('heading', { name: 'Seus NFTs agora estão na sua carteira' })

test.describe('Confirmação do pedido', () => {
  test('pendente vira recibo, sobrevive ao refresh e baixa o carrinho', async ({ page }) => {
    const { orderId } = await placeOrder(page)
    await openApp(page, `/pedido/${orderId}`)

    await expect(receiptTitle(page)).toBeVisible({ timeout: 10_000 })
    await expect(page.getByText(`Pedido ${orderId}`)).toBeVisible()
    await expect(page.getByRole('link', { name: /Ver no Etherscan/ })).toHaveAttribute(
      'href',
      /^https:\/\/etherscan\.io\/tx\/0x[0-9a-f]{64}$/,
    )

    await page.reload()
    await expect(page.locator('#conteudo')).toBeAttached()
    await expect(receiptTitle(page)).toBeVisible()

    const cartCount = await page.evaluate(async () => {
      const token = window.localStorage.getItem('kurio:session-token')
      const cart = await (
        await fetch('/api/cart', { headers: { Authorization: `Bearer ${token}` } })
      ).json()
      return cart.itemCount as number
    })
    expect(cartCount).toBe(0)
  })

  test('o recibo é um retrato da compra: mudar o preço depois não altera', async ({ page }) => {
    const { orderId, nftId, editionId, totalEth } = await placeOrder(page)
    await openApp(page, `/pedido/${orderId}`)
    await expect(receiptTitle(page)).toBeVisible({ timeout: 10_000 })

    await page.evaluate(
      ({ nftId, editionId }) =>
        window.__KURIO_MOCKS__?.updateNft(nftId, { editionId, priceEth: '42' }),
      { nftId, editionId },
    )
    await page.reload()
    await expect(page.locator('#conteudo')).toBeAttached()
    await expect(receiptTitle(page)).toBeVisible()
    await expect(page.getByText('42.00 ETH')).toHaveCount(0)
    const [integer, decimals = ''] = totalEth.split('.')
    await expect(
      page.getByText(`${integer}.${decimals.slice(0, 4).padEnd(2, '0')} ETH`).first(),
    ).toBeVisible()
  })

  test('pedido inexistente ou de outra conta: não encontrado', async ({ page }) => {
    await placeOrder(page)
    await openApp(page, '/pedido/KUR-NAOEXISTE')
    await expect(page.getByRole('heading', { name: 'Pedido não encontrado' })).toBeVisible()
  })
})

test.describe('Pagamento recusado', () => {
  test.use({ mockConfig: { scenario: 'payment-refused' } })

  test('mostra o motivo, sem recibo, e oferece tentar de novo', async ({ page }) => {
    const { orderId } = await placeOrder(page)
    await openApp(page, `/pedido/${orderId}`)

    await expect(page.getByRole('heading', { name: 'Pagamento recusado' })).toBeVisible({
      timeout: 10_000,
    })
    await expect(receiptTitle(page)).toHaveCount(0)
    await page.getByRole('link', { name: 'Tentar de novo' }).click()
    await expect(page).toHaveURL(/\/pagamento$/)
  })
})
