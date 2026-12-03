import type { Page } from '@playwright/test'
import { expect, openApp, test } from './fixtures'

/**
 * Regressão visual das telas principais (desktop 1440 e mobile 390).
 * Primeira execução: `npx playwright test e2e/visual.spec.ts --update-snapshots` gera as referências.
 * Movimento reduzido: o carrossel não gira sozinho e as transições não interferem no print.
 */
test.use({ contextOptions: { reducedMotion: 'reduce' } })

const DEMO = { email: 'demo@kurio.dev', password: 'Kurio2026' }

/**
 * Fontes carregadas e imagens da área visível decodificadas antes do print.
 * Imagens com loading="lazy" fora da tela nunca carregam sem rolar: ficam de fora.
 */
async function settle(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.ready
    const inViewport = (image: HTMLImageElement) => {
      const rect = image.getBoundingClientRect()
      return rect.bottom > 0 && rect.top < window.innerHeight && rect.width > 0
    }
    const pending = [...document.images].filter((image) => !image.complete && inViewport(image))
    const loaded = Promise.all(
      pending.map(
        (image) =>
          new Promise((resolve) => {
            image.addEventListener('load', resolve, { once: true })
            image.addEventListener('error', resolve, { once: true })
          }),
      ),
    )
    // Rede de segurança: nunca trava o teste esperando uma imagem
    await Promise.race([loaded, new Promise((resolve) => setTimeout(resolve, 5_000))])
  })
}

async function snap(page: Page, name: string, mask: ReturnType<Page['locator']>[] = []) {
  await settle(page)
  await expect(page).toHaveScreenshot(`${name}.png`, {
    animations: 'disabled',
    caret: 'hide',
    mask,
    maxDiffPixelRatio: 0.01,
  })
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

async function addToCart(page: Page, token: string | null, nftId = 'golden-beat-207') {
  await page.evaluate(
    async ({ token, nftId }) => {
      const detail = await (await fetch(`/api/nfts/${nftId}`)).json()
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Guest-Id': window.localStorage.getItem('kurio:guest-id') ?? '',
      }
      if (token) headers.Authorization = `Bearer ${token}`
      await fetch('/api/cart/items', {
        method: 'POST',
        headers,
        body: JSON.stringify({ nftId, editionId: detail.editions[0].id, quantity: 1 }),
      })
    },
    { token, nftId },
  )
}

test.describe('Regressão visual', () => {
  test('Início', async ({ page }) => {
    await openApp(page)
    await expect(
      page.getByRole('list', { name: 'NFTs à venda' }).getByRole('listitem').first(),
    ).toBeVisible()
    await snap(page, 'inicio')
  })

  test('Detalhe do NFT', async ({ page }) => {
    await openApp(page, '/nft/emerald-ape-042')
    await expect(page.getByRole('heading', { level: 1, name: 'Emerald Ape #042' })).toBeVisible()
    await snap(page, 'detalhe')
  })

  test('Carrinho com item', async ({ page }) => {
    await openApp(page)
    await addToCart(page, null)
    await openApp(page, '/carrinho')
    await expect(page.getByRole('listitem', { name: 'Golden Beat #207' })).toBeVisible()
    await snap(page, 'carrinho')
  })

  test('Login', async ({ page }) => {
    await openApp(page, '/?conta=entrar')
    await expect(page.getByRole('dialog')).toBeVisible()
    await snap(page, 'login')
  })

  test('Pagamento', async ({ page }) => {
    const token = await login(page)
    await addToCart(page, token)
    await openApp(page, '/pagamento')
    await expect(page.getByRole('radio', { name: /MetaMask/ })).toBeChecked()
    await expect(page.getByText('Golden Beat #207').first()).toBeVisible()
    await snap(page, 'pagamento')
  })

  test('Perfil', async ({ page }) => {
    await login(page)
    await openApp(page, '/perfil')
    await expect(page.getByRole('heading', { name: 'Perfil do colecionador' })).toBeVisible()
    await snap(page, 'perfil')
  })

  test('Carteiras', async ({ page }) => {
    await login(page)
    await openApp(page, '/carteiras')
    await expect(page.getByText('Ethereum · MetaMask')).toBeVisible()
    await snap(page, 'carteiras')
  })
})
