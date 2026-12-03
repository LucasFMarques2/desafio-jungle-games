import type { Page } from '@playwright/test'
import { expect, openApp, test } from './fixtures'

/** Credenciais fictícias do seed (README) */
const DEMO = { email: 'demo@kurio.dev', password: 'Kurio2026' }
const ANA = { email: 'ana@kurio.dev', password: 'Kurio2026' }

const collector = {
  displayName: 'Colecionador Demo',
  username: 'colecionador',
  email: 'demo@kurio.dev',
}

async function login(page: Page, credentials: { email: string; password: string }) {
  return page.evaluate(async (body) => {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    return ((await response.json()) as { token: string }).token
  }, credentials)
}

async function api(
  page: Page,
  token: string,
  path: string,
  options: { method?: string; body?: unknown; key?: string } = {},
) {
  return page.evaluate(
    async ({ token, path, method, body, key }) => {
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
      const text = await response.text()
      return { status: response.status, body: text ? JSON.parse(text) : null }
    },
    { token, path, method: options.method ?? 'GET', body: options.body, key: options.key },
  )
}

/** Login + 1 unidade no carrinho + cotação + carteira principal conectada */
async function prepareCheckout(page: Page, nftId = 'golden-beat-207') {
  await openApp(page)
  const token = await login(page, DEMO)
  const detail = (await api(page, token, `/api/nfts/${nftId}`)).body
  const edition = detail.editions.find((item: { available: number }) => item.available > 1)
  await api(page, token, '/api/cart/items', {
    method: 'POST',
    body: { nftId, editionId: edition.id, quantity: 1 },
  })
  const wallets = (await api(page, token, '/api/wallets')).body.wallets
  const wallet = wallets[0]
  const quote = await api(page, token, '/api/checkout/quote', { method: 'POST' })
  const connection = await api(page, token, '/api/wallet-sessions', {
    method: 'POST',
    body: { walletId: wallet.id },
  })
  const orderBody = {
    quoteId: quote.body.quoteId,
    walletId: wallet.id,
    walletSessionId: connection.body?.id ?? '',
    network: wallet.network,
    collector,
  }
  return { token, nftId, edition, wallet, quote, connection, orderBody }
}

async function waitSettled(page: Page, token: string, orderId: string) {
  let order = await api(page, token, `/api/orders/${orderId}`)
  await expect
    .poll(
      async () => {
        order = await api(page, token, `/api/orders/${orderId}`)
        return order.body.status
      },
      { timeout: 5_000 },
    )
    .not.toBe('pending')
  return order.body
}

test.describe('API de carteiras (MSW)', () => {
  test('lista as carteiras da conta, principal primeiro, e exige login', async ({ page }) => {
    await openApp(page)
    const anonymous = await page.evaluate(async () => (await fetch('/api/wallets')).status)
    expect(anonymous).toBe(401)

    const token = await login(page, DEMO)
    const { body } = await api(page, token, '/api/wallets')
    expect(body.wallets.map((wallet: { role: string }) => wallet.role)).toEqual([
      'primary',
      'secondary',
    ])
  })

  test('valida o endereço conforme a rede', async ({ page }) => {
    await openApp(page)
    const token = await login(page, ANA)
    const invalid = await api(page, token, '/api/wallets', {
      method: 'POST',
      body: { role: 'secondary', provider: 'metamask', network: 'polygon', address: '0x123' },
    })
    expect(invalid.status).toBe(422)
    expect(invalid.body.error.fields.address).toContain('0x')

    const created = await api(page, token, '/api/wallets', {
      method: 'POST',
      body: {
        role: 'secondary',
        provider: 'metamask',
        network: 'polygon',
        address: '0x1111111111111111111111111111111111111111',
      },
    })
    expect(created.status).toBe(201)

    const duplicate = await api(page, token, '/api/wallets', {
      method: 'POST',
      body: {
        role: 'secondary',
        provider: 'coinbase',
        network: 'ethereum',
        address: '0x2222222222222222222222222222222222222222',
      },
    })
    expect(duplicate.status).toBe(409)
  })
})

test.describe('API de pagamento e pedidos (MSW)', () => {
  test('cotação, pedido idempotente, confirmação e baixa no carrinho', async ({ page }) => {
    const { token, nftId, edition, quote, connection, orderBody } = await prepareCheckout(page)
    expect(quote.status).toBe(201)
    expect(quote.body.items).toHaveLength(1)
    expect(connection.status).toBe(201)

    const missingKey = await api(page, token, '/api/orders', { method: 'POST', body: orderBody })
    expect(missingKey.status).toBe(422)

    const key = 'tentativa-0001'
    const created = await api(page, token, '/api/orders', { method: 'POST', body: orderBody, key })
    expect(created.status).toBe(201)
    expect(created.body).toMatchObject({ status: 'pending', totalEth: quote.body.totalEth })

    // Clique repetido: mesma chave e mesmo corpo devolvem o mesmo pedido
    const repeated = await api(page, token, '/api/orders', { method: 'POST', body: orderBody, key })
    expect(repeated.status).toBe(200)
    expect(repeated.body.id).toBe(created.body.id)

    // Mesma chave com outro corpo é conflito
    const reused = await api(page, token, '/api/orders', {
      method: 'POST',
      body: { ...orderBody, collector: { ...collector, note: 'outro pedido' } },
      key,
    })
    expect(reused.status).toBe(409)

    const order = await waitSettled(page, token, created.body.id)
    expect(order.status).toBe('confirmed')
    expect(order.transaction.hash).toMatch(/^0x[0-9a-f]{64}$/)

    const cart = (await api(page, token, '/api/cart')).body
    expect(cart.itemCount).toBe(0)
    const detail = (await api(page, token, `/api/nfts/${nftId}`)).body
    const after = detail.editions.find((item: { id: string }) => item.id === edition.id)
    expect(after.available).toBe(edition.available - 1)

    // Pedido de outra conta não aparece
    const anaToken = await login(page, ANA)
    const foreign = await api(page, anaToken, `/api/orders/${created.body.id}`)
    expect(foreign.status).toBe(404)
  })

  test('mudança de preço depois da revisão exige nova confirmação', async ({ page }) => {
    const { token, nftId, edition, orderBody } = await prepareCheckout(page)
    await page.evaluate(
      ({ nftId, editionId }) =>
        window.__KURIO_MOCKS__?.updateNft(nftId, { editionId, priceEth: '9.99' }),
      { nftId, editionId: edition.id },
    )

    const order = await api(page, token, '/api/orders', {
      method: 'POST',
      body: orderBody,
      key: 'tentativa-preco',
    })
    expect(order.status).toBe(409)
    expect(order.body.error.code).toBe('availability_conflict')

    // Com o aviso pendente no carrinho, nem a cotação sai
    const quote = await api(page, token, '/api/checkout/quote', { method: 'POST' })
    expect(quote.status).toBe(409)
  })

  test('carteira desconectada não confirma', async ({ page }) => {
    const { token, connection, orderBody } = await prepareCheckout(page)
    const disconnected = await api(page, token, `/api/wallet-sessions/${connection.body.id}`, {
      method: 'DELETE',
    })
    expect(disconnected.status).toBe(204)
    const order = await api(page, token, '/api/orders', {
      method: 'POST',
      body: orderBody,
      key: 'tentativa-desconectada',
    })
    expect(order.status).toBe(409)
  })
})

test.describe('Pagamento recusado', () => {
  test.use({ mockConfig: { scenario: 'payment-refused' } })

  test('pedido termina recusado, devolve o estoque e mantém o carrinho', async ({ page }) => {
    const { token, nftId, edition, orderBody } = await prepareCheckout(page)
    const created = await api(page, token, '/api/orders', {
      method: 'POST',
      body: orderBody,
      key: 'tentativa-recusada',
    })
    const order = await waitSettled(page, token, created.body.id)
    expect(order).toMatchObject({ status: 'refused', transaction: null })
    expect(order.failureReason).toBeTruthy()

    const detail = (await api(page, token, `/api/nfts/${nftId}`)).body
    const after = detail.editions.find((item: { id: string }) => item.id === edition.id)
    expect(after.available).toBe(edition.available)
    expect((await api(page, token, '/api/cart')).body.itemCount).toBe(1)
  })
})

test.describe('Conexão da carteira recusada', () => {
  test.use({ mockConfig: { scenario: 'wallet-rejected' } })

  test('responde 403 forbidden', async ({ page }) => {
    const { connection } = await prepareCheckout(page)
    expect(connection.status).toBe(403)
    expect(connection.body.error.code).toBe('forbidden')
  })
})

test.describe('Resposta perdida depois de criar o pedido', () => {
  test.use({ mockConfig: { scenario: 'order-timeout' } })

  test('repetir com a mesma chave recupera o mesmo pedido', async ({ page }) => {
    const { token, orderBody } = await prepareCheckout(page)
    const key = 'tentativa-timeout'
    const first = await api(page, token, '/api/orders', { method: 'POST', body: orderBody, key })
    expect(first.status).toBe(503)

    const retry = await api(page, token, '/api/orders', { method: 'POST', body: orderBody, key })
    expect(retry.status).toBe(200)
    const again = await api(page, token, '/api/orders', { method: 'POST', body: orderBody, key })
    expect(again.body.id).toBe(retry.body.id)
  })
})
