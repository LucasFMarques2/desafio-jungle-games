import type { Page } from '@playwright/test'
import { expect, openApp, test } from './fixtures'

/** Contrato de conta, sessão, favoritos e carrinho por dono (MSW). */

interface Result {
  status: number
  body: unknown
}

/** fetch dentro da página (passa pelo MSW), com token e id de visitante opcionais. */
async function call(
  page: Page,
  path: string,
  options: { method?: string; body?: unknown; token?: string; guestId?: string } = {},
): Promise<Result> {
  return page.evaluate(
    async ({ path, options }) => {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' }
      if (options.token) headers.Authorization = `Bearer ${options.token}`
      if (options.guestId) headers['X-Guest-Id'] = options.guestId
      const response = await fetch(path, {
        method: options.method ?? 'GET',
        headers,
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
      })
      const text = await response.text()
      return { status: response.status, body: text ? JSON.parse(text) : null }
    },
    { path, options },
  )
}

const demo = { email: 'demo@kurio.dev', password: 'Kurio2026' }

test.describe('API de conta e sessão (MSW)', () => {
  test('login, consulta da sessão e logout', async ({ page }) => {
    await openApp(page)

    const wrong = await call(page, '/api/auth/login', {
      method: 'POST',
      body: { ...demo, password: 'errada123' },
    })
    expect(wrong.status).toBe(401)
    expect(wrong.body).toMatchObject({ error: { code: 'invalid_credentials' } })

    const login = await call(page, '/api/auth/login', { method: 'POST', body: demo })
    expect(login.status).toBe(200)
    const { token, user } = login.body as { token: string; user: Record<string, unknown> }
    expect(user.email).toBe(demo.email)
    // A senha (nem o hash) nunca sai da API
    expect(user).not.toHaveProperty('passwordHash')

    expect((await call(page, '/api/auth/session', { token })).status).toBe(200)
    expect((await call(page, '/api/auth/logout', { method: 'POST', token })).status).toBe(204)
    const after = await call(page, '/api/auth/session', { token })
    expect(after.status).toBe(401)
    expect(after.body).toMatchObject({ error: { code: 'session_invalid' } })
  })

  test('cadastro valida campos e recusa e-mail repetido', async ({ page }) => {
    await openApp(page)

    const invalid = await call(page, '/api/auth/register', {
      method: 'POST',
      body: { username: 'a', email: 'sem-arroba', password: 'curta' },
    })
    expect(invalid.status).toBe(422)
    expect(invalid.body).toMatchObject({
      error: {
        code: 'validation_error',
        fields: {
          username: expect.any(String),
          email: expect.any(String),
          password: expect.any(String),
        },
      },
    })

    const conflict = await call(page, '/api/auth/register', {
      method: 'POST',
      body: { username: 'novo_user', email: 'DEMO@kurio.dev', password: 'Senha1234' },
    })
    expect(conflict.status).toBe(409)
    expect(conflict.body).toMatchObject({
      error: { code: 'conflict', fields: { email: expect.any(String) } },
    })

    const created = await call(page, '/api/auth/register', {
      method: 'POST',
      body: { username: 'novo_user', email: 'novo@kurio.dev', password: 'Senha1234' },
    })
    expect(created.status).toBe(201)

    // A conta criada entra com a mesma senha depois (persistida com hash)
    const login = await call(page, '/api/auth/login', {
      method: 'POST',
      body: { email: 'novo@kurio.dev', password: 'Senha1234' },
    })
    expect(login.status).toBe(200)
  })

  test('sessão expirada responde 401 session_invalid', async ({ page }) => {
    await openApp(page)
    const { token } = (await call(page, '/api/auth/login', { method: 'POST', body: demo }))
      .body as {
      token: string
    }

    await page.evaluate(() => window.__KURIO_MOCKS__?.expireSessions())

    const session = await call(page, '/api/auth/session', { token })
    expect(session.status).toBe(401)
    // Rotas privadas também, e o carrinho não cai no de visitante por engano
    expect((await call(page, '/api/favorites', { token })).status).toBe(401)
    expect((await call(page, '/api/cart', { token })).status).toBe(401)
  })

  test('favoritos exigem login e persistem por usuário', async ({ page }) => {
    await openApp(page)
    expect((await call(page, '/api/favorites')).status).toBe(401)

    const { token } = (await call(page, '/api/auth/login', { method: 'POST', body: demo }))
      .body as {
      token: string
    }
    await call(page, '/api/favorites/emerald-ape-042', { method: 'PUT', token })
    await call(page, '/api/favorites/emerald-ape-042', { method: 'PUT', token })
    await call(page, '/api/favorites/sage-nomad-009', { method: 'PUT', token })
    await call(page, '/api/favorites/sage-nomad-009', { method: 'DELETE', token })
    expect((await call(page, '/api/favorites/nao-existe', { method: 'PUT', token })).status).toBe(
      404,
    )

    await page.reload()
    await expect(page.locator('#conteudo')).toBeAttached()
    const list = await call(page, '/api/favorites', { token })
    expect(list.body).toEqual({ nftIds: ['emerald-ape-042'] })
  })

  test('itens do visitante vão para o carrinho da conta ao entrar', async ({ page }) => {
    await openApp(page)
    const guestId = 'visitante-teste'
    const detail = (await call(page, '/api/nfts/golden-beat-207')).body as {
      id: string
      editions: Array<{ id: string }>
    }
    const editionId = detail.editions[0]?.id

    await call(page, '/api/cart/items', {
      method: 'POST',
      guestId,
      body: { nftId: detail.id, editionId, quantity: 1 },
    })

    const login = await call(page, '/api/auth/login', { method: 'POST', body: demo, guestId })
    const { token } = login.body as { token: string }

    const userCart = await call(page, '/api/cart', { token, guestId })
    expect(userCart.body).toMatchObject({ itemCount: 1, items: [{ nftId: detail.id }] })
    // O carrinho do visitante foi consumido na mescla
    const guestCart = await call(page, '/api/cart', { guestId })
    expect(guestCart.body).toMatchObject({ itemCount: 0 })
  })
})
