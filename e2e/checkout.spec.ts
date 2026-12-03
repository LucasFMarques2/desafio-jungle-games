import type { Page } from '@playwright/test'
import { expect, openApp, test } from './fixtures'

/** Credenciais fictícias do seed (README) */
const DEMO = { email: 'demo@kurio.dev', password: 'Kurio2026' }

/** Entra pela API, guarda o token como o app faz e põe 1 unidade no carrinho da conta. */
async function startCheckout(page: Page, { withItem = true } = {}) {
  await openApp(page)
  const added = await page.evaluate(
    async ({ credentials, withItem }) => {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials),
      })
      const { token } = (await response.json()) as { token: string }
      window.localStorage.setItem('kurio:session-token', token)
      if (!withItem) return null
      const detail = await (await fetch('/api/nfts/golden-beat-207')).json()
      const edition = (detail.editions as Array<{ id: string; available: number }>).find(
        (item) => item.available > 1,
      )!
      await fetch('/api/cart/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ nftId: detail.id, editionId: edition.id, quantity: 1 }),
      })
      return { nftId: detail.id as string, editionId: edition.id }
    },
    { credentials: DEMO, withItem },
  )
  await openApp(page, '/pagamento')
  return added
}

/** Escopo do formulário: o rodapé também tem um campo de e-mail (newsletter). */
const collectorForm = (page: Page) => page.getByRole('form', { name: 'Perfil do colecionador' })
const confirmButton = (page: Page) => page.getByRole('button', { name: 'Confirmar compra' })
const review = (page: Page) => page.getByRole('dialog', { name: 'Revise sua compra' })

async function openReview(page: Page) {
  await expect(page.getByText('Golden Beat #207').first()).toBeVisible()
  await confirmButton(page).click()
  await expect(review(page)).toBeVisible()
}

test.describe('Pagamento', () => {
  test('sem itens: avisa que não há o que pagar', async ({ page }) => {
    await startCheckout(page, { withItem: false })
    await expect(page.getByRole('heading', { name: 'Nada para pagar' })).toBeVisible()
  })

  test('vem preenchido com a conta e valida antes de revisar', async ({ page }) => {
    await startCheckout(page)
    await expect(collectorForm(page).getByLabel('Nome de exibição')).toHaveValue(
      'Colecionador Demo',
    )
    await expect(collectorForm(page).getByLabel('E-mail')).toHaveValue('demo@kurio.dev')

    const username = collectorForm(page).getByLabel('Nome de usuário')
    await username.fill('')
    await confirmButton(page).click()
    await expect(username).toHaveAttribute('aria-invalid', 'true')
    await expect(username).toBeFocused()
    await expect(review(page)).toBeHidden()
  })

  test('a rede filtra as carteiras cadastradas', async ({ page }) => {
    await startCheckout(page)
    await expect(page.getByRole('radio', { name: /MetaMask/ })).toBeChecked()
    await page.getByRole('combobox', { name: /^Rede/ }).selectOption('polygon')
    await expect(page.getByRole('radio', { name: /Coinbase Wallet/ })).toBeChecked()
    await expect(page.getByRole('radio', { name: /MetaMask/ })).toHaveCount(0)
  })

  test('revisa, conecta a carteira e cria o pedido uma vez', async ({ page }) => {
    await startCheckout(page)
    await openReview(page)
    await expect(review(page).getByText('Principal · MetaMask')).toBeVisible()

    // Voltar e editar mantém a carteira conectada
    await review(page).getByRole('button', { name: 'Voltar e editar' }).click()
    await expect(review(page)).toBeHidden()
    await expect(page.getByText('Conectada')).toBeVisible()

    await openReview(page)
    const orders: string[] = []
    page.on('request', (request) => {
      if (request.method() === 'POST' && request.url().endsWith('/api/orders')) {
        orders.push(request.headers()['idempotency-key'] ?? '')
      }
    })
    const pay = review(page).getByRole('button', { name: /^Pagar/ })
    await pay.click()
    await expect(page).toHaveURL(/\/pedido\/KUR-[0-9A-F]+$/)
    expect(orders).toHaveLength(1)
    expect(orders[0]).not.toBe('')
  })

  test('mudança de preço durante a revisão fecha a revisão e exige nova confirmação', async ({
    page,
  }) => {
    const added = await startCheckout(page)
    await openReview(page)
    // O tempo real avisa na hora: a revisão fecha antes de o usuário conseguir pagar o preço antigo
    await page.evaluate(
      ({ nftId, editionId }) =>
        window.__KURIO_MOCKS__?.updateNft(nftId, { editionId, priceEth: '7.77' }),
      added!,
    )

    await expect(review(page)).toBeHidden()
    await expect(page.getByText(/mudaram de preço ou estoque/)).toBeVisible()
    await expect(confirmButton(page)).toBeDisabled()

    await page.getByRole('button', { name: 'Aceitar novos preços' }).click()
    await expect(page.getByText('7.77 ETH').filter({ visible: true }).first()).toBeVisible()
    await expect(confirmButton(page)).toBeEnabled()
    // Nova confirmação: a revisão abre de novo já com o preço novo
    await confirmButton(page).click()
    await expect(review(page).getByText('7.77 ETH').first()).toBeVisible()
  })
})

test.describe('Pagamento: carteira recusa a conexão', () => {
  test.use({ mockConfig: { scenario: 'wallet-rejected' } })

  test('mostra o motivo e não abre a revisão', async ({ page }) => {
    await startCheckout(page)
    await expect(page.getByText('Golden Beat #207').first()).toBeVisible()
    await confirmButton(page).click()
    await expect(page.getByRole('alert').filter({ hasText: 'conexão foi recusada' })).toBeVisible()
    await expect(review(page)).toBeHidden()
  })
})

test.describe('Pagamento: resposta perdida', () => {
  test.use({ mockConfig: { scenario: 'order-timeout' } })

  test('repete com a mesma chave e chega ao mesmo pedido', async ({ page }) => {
    await startCheckout(page)
    await openReview(page)
    const keys: string[] = []
    page.on('request', (request) => {
      if (request.method() === 'POST' && request.url().endsWith('/api/orders')) {
        keys.push(request.headers()['idempotency-key'] ?? '')
      }
    })
    await review(page)
      .getByRole('button', { name: /^Pagar/ })
      .click()
    await expect(page).toHaveURL(/\/pedido\/KUR-[0-9A-F]+$/)
    expect(keys.length).toBe(2)
    expect(new Set(keys).size).toBe(1)
  })
})
