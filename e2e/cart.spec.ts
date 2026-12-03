import type { Page } from '@playwright/test'
import { expect, openApp, test } from './fixtures'

const isDesktop = (projectName: string) => projectName === 'desktop-chromium'

/** Adiciona pelo mesmo visitante que o app usa (id salvo no localStorage). */
async function addToCart(page: Page, nftId: string, quantity = 1) {
  return page.evaluate(
    async ({ nftId, quantity }) => {
      const detail = await (await fetch(`/api/nfts/${nftId}`)).json()
      type Edition = { id: string; available: number }
      const editions = detail.editions as Edition[]
      // Prefere uma edição com estoque para testar quantidades; senão, qualquer uma disponível
      const edition =
        editions.find((item) => item.available >= 3) ?? editions.find((item) => item.available > 0)
      if (!edition) throw new Error(`Sem edição disponível para ${nftId}`)
      await fetch('/api/cart/items', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Guest-Id': window.localStorage.getItem('kurio:guest-id') ?? '',
        },
        body: JSON.stringify({ nftId, editionId: edition.id, quantity }),
      })
      return { editionId: edition.id as string }
    },
    { nftId, quantity },
  )
}

/** Mesmo formato da tela: mínimo 2 e máximo 4 casas, "ETH" no fim. */
function formatEth(value: string) {
  const [integer, decimals = ''] = value.split('.')
  return `${integer}.${decimals.slice(0, 4).padEnd(2, '0')} ETH`
}

const row = (page: Page, name: string) => page.getByRole('listitem', { name })
const summary = (page: Page) => page.locator('section[aria-labelledby="resumo-titulo"]')

test.describe('Carrinho', () => {
  test('vazio: convida a explorar', async ({ page }) => {
    await openApp(page, '/carrinho')
    await expect(page.getByRole('heading', { name: 'Seu carrinho está vazio' })).toBeVisible()
    await page.getByRole('link', { name: 'Explorar NFTs' }).click()
    await expect(page).toHaveURL(/\/#catalogo$/)
  })

  test('altera quantidade, mostra os valores da API e remove', async ({ page }) => {
    await openApp(page)
    await addToCart(page, 'emerald-ape-042')
    await openApp(page, '/carrinho')

    const item = row(page, 'Emerald Ape #042')
    await expect(item).toBeVisible()
    await expect(item.getByRole('button', { name: 'Diminuir quantidade' })).toBeDisabled()

    await item.getByRole('button', { name: 'Aumentar quantidade' }).click()
    await expect(item.locator('output')).toHaveText('2')

    const cart = await page.evaluate(async () => {
      const response = await fetch('/api/cart', {
        headers: { 'X-Guest-Id': window.localStorage.getItem('kurio:guest-id') ?? '' },
      })
      return (await response.json()) as { totalEth: string; subtotalEth: string }
    })
    await expect(summary(page)).toContainText(formatEth(cart.subtotalEth))
    await expect(summary(page)).toContainText(formatEth(cart.totalEth))

    await item.getByRole('button', { name: 'Remover Emerald Ape #042 do carrinho' }).click()
    await expect(
      page.getByRole('status').filter({ hasText: 'Emerald Ape #042 saiu do carrinho.' }),
    ).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Seu carrinho está vazio' })).toBeVisible()
  })

  test('cupom: inválido, expirado, válido e remoção', async ({ page }) => {
    await openApp(page)
    await addToCart(page, 'emerald-ape-042')
    await openApp(page, '/carrinho')

    const input = page.getByLabel('Código promocional')
    const apply = page.getByRole('button', { name: 'Aplicar' })

    await input.fill('NAOEXISTE')
    await apply.click()
    await expect(page.getByRole('alert')).toHaveText('Cupom inválido. Confira o código.')
    await expect(input).toHaveAttribute('aria-invalid', 'true')

    await input.fill('bemvindo')
    await apply.click()
    await expect(page.getByRole('alert')).toHaveText('Este cupom expirou.')

    await input.fill('kurio10')
    await apply.click()
    await expect(page.getByRole('button', { name: 'Remover cupom KURIO10' })).toBeVisible()
    await expect(summary(page)).toContainText('10% de desconto')

    // O cupom fica no servidor: continua depois do refresh
    await page.reload()
    await expect(page.locator('#conteudo')).toBeAttached()
    await page.getByRole('button', { name: 'Remover cupom KURIO10' }).click()
    await expect(page.getByLabel('Código promocional')).toBeVisible()
  })

  test('preço que muda bloqueia a finalização até aceitar', async ({ page }) => {
    await openApp(page)
    const { editionId } = await addToCart(page, 'emerald-ape-042')
    await page.evaluate(
      ({ editionId }) =>
        window.__KURIO_MOCKS__?.updateNft('emerald-ape-042', { editionId, priceEth: '2.5' }),
      { editionId },
    )
    await openApp(page, '/carrinho')

    await expect(page.getByRole('alert').filter({ hasText: 'Alguns itens mudaram' })).toBeVisible()
    await expect(row(page, 'Emerald Ape #042')).toContainText('para 2.50 ETH')
    const finish = page.getByRole('button', { name: 'Conectar e finalizar' })
    await expect(finish).toBeDisabled()

    await page.getByRole('button', { name: 'Aceitar novos preços' }).click()
    await expect(finish).toBeEnabled()
  })

  test('esgotado: avisa e só libera depois de remover', async ({ page }) => {
    await openApp(page)
    await addToCart(page, 'golden-beat-207')
    const { editionId } = await addToCart(page, 'emerald-ape-042')
    await page.evaluate(
      ({ editionId }) =>
        window.__KURIO_MOCKS__?.updateNft('emerald-ape-042', { editionId, available: 0 }),
      { editionId },
    )
    await openApp(page, '/carrinho')

    const item = row(page, 'Emerald Ape #042')
    await expect(item).toContainText('Esta edição esgotou')
    await expect(page.getByRole('button', { name: 'Conectar e finalizar' })).toBeDisabled()

    await item.getByRole('button', { name: 'Remover Emerald Ape #042 do carrinho' }).click()
    await expect(page.getByRole('button', { name: 'Conectar e finalizar' })).toBeEnabled()
  })

  test('visitante: finalizar pede login e segue para o pagamento', async ({ page }) => {
    await openApp(page)
    await addToCart(page, 'emerald-ape-042')
    await openApp(page, '/carrinho')

    await page.getByRole('button', { name: 'Conectar e finalizar' }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await dialog.getByLabel('E-mail').fill('demo@kurio.dev')
    await dialog.getByLabel('Senha', { exact: true }).fill('Kurio2026')
    await dialog.getByRole('button', { name: 'Entrar', exact: true }).click()

    await expect(page).toHaveURL(/\/pagamento$/)
  })

  test('carrinho continua depois do refresh', async ({ page }, testInfo) => {
    await openApp(page)
    await addToCart(page, 'golden-beat-207', 2)
    await openApp(page, '/carrinho')
    await page.reload()
    await expect(page.locator('#conteudo')).toBeAttached()
    await expect(row(page, 'Golden Beat #207').locator('output')).toHaveText('2')
    if (isDesktop(testInfo.project.name)) {
      await expect(page.getByRole('link', { name: 'Carrinho, 2 itens' })).toBeVisible()
    }
  })
})
