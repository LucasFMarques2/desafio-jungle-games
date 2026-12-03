import type { Page } from '@playwright/test'
import { expect, openApp, test } from './fixtures'

const isDesktop = (projectName: string) => projectName === 'desktop-chromium'
const PASSWORD = 'Kurio2026'
const heartName = /^(Favoritar|Remover) Emerald Ape #042( dos favoritos)?$/

async function login(page: Page, email: string) {
  await openApp(page, '/?conta=entrar')
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('E-mail').fill(email)
  await dialog.getByLabel('Senha', { exact: true }).fill(PASSWORD)
  await dialog.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(dialog).toBeHidden()
}

/** Coração do Emerald Ape no detalhe: botão "Favoritar" (desktop) ou coração do topo (mobile). */
function heart(page: Page) {
  return page.getByRole('button', { name: heartName })
}

test.describe('Favoritos', () => {
  test('visitante: favoritar pede login', async ({ page }) => {
    await openApp(page, '/nft/emerald-ape-042')
    await heart(page).click()

    await expect(page).toHaveURL(/conta=entrar/)
    await expect(page.getByRole('dialog')).toBeVisible()
  })

  test('favorito fica salvo para o usuário depois do refresh', async ({ page }) => {
    await login(page, 'demo@kurio.dev')
    await openApp(page, '/nft/emerald-ape-042')

    await expect(heart(page)).toHaveAttribute('aria-pressed', 'false')
    await heart(page).click()
    await expect(heart(page)).toHaveAttribute('aria-pressed', 'true')

    await page.reload()
    await expect(page.locator('#conteudo')).toBeAttached()
    await expect(heart(page)).toHaveAttribute('aria-pressed', 'true')

    // Desfavoritar também persiste
    await heart(page).click()
    await expect(heart(page)).toHaveAttribute('aria-pressed', 'false')
    await page.reload()
    await expect(page.locator('#conteudo')).toBeAttached()
    await expect(heart(page)).toHaveAttribute('aria-pressed', 'false')
  })

  test('falha da API desfaz a mudança e avisa; depois funciona de novo', async ({ page }) => {
    await login(page, 'demo@kurio.dev')
    await openApp(page, '/nft/emerald-ape-042')
    await expect(heart(page)).toHaveAttribute('aria-pressed', 'false')

    // Só as mutations (PUT/DELETE /api/favorites/:id) falham; a consulta continua ok
    await page.evaluate(() =>
      window.__KURIO_MOCKS__?.setConfig({
        failure: 'server-error',
        failurePath: '/api/favorites/',
      }),
    )
    await heart(page).click()

    await expect(
      page.getByRole('alert').filter({ hasText: 'Não foi possível atualizar seus favoritos' }),
    ).toBeVisible()
    await expect(heart(page)).toHaveAttribute('aria-pressed', 'false')

    await page.evaluate(() => window.__KURIO_MOCKS__?.setConfig({ failure: 'none' }))
    await heart(page).click()
    await expect(heart(page)).toHaveAttribute('aria-pressed', 'true')
  })

  test('troca de usuário não mostra os favoritos da conta anterior', async ({ page }, testInfo) => {
    test.skip(!isDesktop(testInfo.project.name), 'Menu da conta (sair) fica no header do desktop')
    await login(page, 'demo@kurio.dev')
    await openApp(page, '/nft/emerald-ape-042')
    await heart(page).click()
    await expect(heart(page)).toHaveAttribute('aria-pressed', 'true')

    await page.getByRole('button', { name: 'Conta de Colecionador Demo' }).click()
    await page.getByRole('menuitem', { name: 'Sair' }).click()
    await expect(page.getByRole('link', { name: 'Entrar' })).toBeVisible()

    await login(page, 'ana@kurio.dev')
    await expect(page.getByRole('button', { name: 'Conta de Ana Colecionadora' })).toBeVisible()
    await openApp(page, '/nft/emerald-ape-042')
    await expect(heart(page)).toHaveAttribute('aria-pressed', 'false')
  })

  test('mobile: coração do card no catálogo', async ({ page }, testInfo) => {
    test.skip(isDesktop(testInfo.project.name), 'O card do desktop não tem coração no Figma')
    await login(page, 'demo@kurio.dev')
    await openApp(page)

    const cardHeart = page
      .getByRole('list', { name: 'NFTs à venda' })
      .getByRole('button', { name: heartName })
    await cardHeart.click()
    await expect(cardHeart).toHaveAttribute('aria-pressed', 'true')
  })
})
