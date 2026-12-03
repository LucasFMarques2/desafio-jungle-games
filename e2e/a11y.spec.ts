import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { expect, openApp, test } from './fixtures'

const DEMO = { email: 'demo@kurio.dev', password: 'Kurio2026' }

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

const DEVTOOLS = ['.tsqd-parent-container', '[class*="TanStackRouterDevtools"]', '[class*="tsr-"]']

async function scan(page: Page) {
  await page.waitForLoadState('networkidle')
  await page.evaluate(() => document.fonts.ready)
  let builder = new AxeBuilder({ page }).withTags(WCAG_TAGS)
  for (const selector of DEVTOOLS) builder = builder.exclude(selector)
  const { violations } = await builder.analyze()

  const report = violations.map((violation) => {
    const nodes = violation.nodes
      .slice(0, 6)
      .map(
        (node) =>
          `    - ${node.target.join(' ')}\n      ${node.failureSummary?.split('\n').slice(1, 3).join(' | ')}`,
      )
      .join('\n')
    return `[${violation.impact}] ${violation.id} (${violation.nodes.length}x): ${violation.help}\n${nodes}`
  })

  expect(report, report.join('\n\n')).toEqual([])
}

async function signIn(page: Page) {
  await openApp(page)
  await page.evaluate(async (credentials) => {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    })
    const { token } = (await response.json()) as { token: string }
    window.localStorage.setItem('kurio:session-token', token)
    const detail = await (await fetch('/api/nfts/emerald-ape-042')).json()
    const edition = (detail.editions as Array<{ id: string; available: number }>).find(
      (item) => item.available > 0,
    )!
    await fetch('/api/cart/items', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ nftId: detail.id, editionId: edition.id, quantity: 1 }),
    })
  }, DEMO)
}

async function placeOrder(page: Page) {
  return page.evaluate(async () => {
    const token = window.localStorage.getItem('kurio:session-token')!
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
      'pedido-a11y-0001',
    )
    return order.id as string
  })
}

test.describe('Acessibilidade (axe, WCAG 2.2 AA)', () => {
  test('início', async ({ page }) => {
    await openApp(page)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await scan(page)
  })

  test('detalhe do NFT', async ({ page }) => {
    await openApp(page, '/nft/emerald-ape-042')
    await expect(page.getByRole('heading', { name: 'Emerald Ape #042' })).toBeVisible()
    await scan(page)
  })

  test('NFT inexistente', async ({ page }) => {
    await openApp(page, '/nft/nao-existe')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await scan(page)
  })

  test('carrinho vazio', async ({ page }) => {
    await openApp(page, '/carrinho')
    await expect(page.getByRole('heading', { name: 'Seu carrinho está vazio' })).toBeVisible()
    await scan(page)
  })

  test('diálogo de login com erros', async ({ page }) => {
    await openApp(page, '/?conta=entrar')
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: 'Entrar' }).click()
    await expect(dialog.getByLabel('E-mail')).toHaveAttribute('aria-invalid', 'true')
    await scan(page)
  })

  test('diálogo de cadastro', async ({ page }) => {
    await openApp(page, '/?conta=cadastro')
    await expect(page.getByRole('dialog')).toBeVisible()
    await scan(page)
  })

  test('carrinho com item', async ({ page }) => {
    await signIn(page)
    await openApp(page, '/carrinho')
    await expect(page.getByText('Emerald Ape #042').first()).toBeVisible()
    await scan(page)
  })

  test('pagamento', async ({ page }) => {
    await signIn(page)
    await openApp(page, '/pagamento')
    await expect(page.getByRole('heading', { name: 'Pagamento', level: 1 })).toBeVisible()
    await expect(page.locator('form').first()).toBeVisible()
    await scan(page)
  })

  test('confirmação do pedido', async ({ page }) => {
    await signIn(page)
    const orderId = await placeOrder(page)
    await openApp(page, `/pedido/${orderId}`)
    await expect(
      page.getByRole('heading', { name: 'Seus NFTs agora estão na sua carteira' }),
    ).toBeVisible({ timeout: 10_000 })
    await scan(page)
  })

  test('perfil', async ({ page }) => {
    await signIn(page)
    await openApp(page, '/perfil')
    await expect(page.getByLabel('Nome de exibição')).toHaveValue('Colecionador Demo')
    await scan(page)
  })

  test('carteiras', async ({ page }) => {
    await signIn(page)
    await openApp(page, '/carteiras')
    await expect(page.getByRole('heading', { name: 'Carteiras', level: 1 })).toBeAttached()
    await scan(page)
  })
})
