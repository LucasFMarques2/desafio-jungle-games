import type { Page } from '@playwright/test'
import { expect, openApp, test } from './fixtures'

const isDesktop = (projectName: string) => projectName === 'desktop-chromium'
const demo = { email: 'demo@kurio.dev', password: 'Kurio2026', name: 'Colecionador Demo' }

function authDialog(page: Page) {
  return page.getByRole('dialog')
}

async function fillLogin(page: Page, email: string, password: string) {
  const dialog = authDialog(page)
  await dialog.getByLabel('E-mail').fill(email)
  await dialog.getByLabel('Senha', { exact: true }).fill(password)
  await dialog.getByRole('button', { name: 'Entrar', exact: true }).click()
}

/** Desktop: botão do header. Mobile: o ícone de perfil da barra leva ao login. */
async function openLogin(page: Page, projectName: string) {
  if (isDesktop(projectName)) {
    await page.getByRole('link', { name: 'Entrar' }).click()
  } else {
    await page
      .getByRole('navigation', { name: 'Navegação principal' })
      .getByRole('link', { name: 'Minha conta' })
      .click()
  }
  await expect(authDialog(page)).toBeVisible()
}

async function expectLoggedIn(page: Page, projectName: string) {
  await expect(authDialog(page)).toBeHidden()
  if (isDesktop(projectName)) {
    await expect(page.getByRole('button', { name: `Conta de ${demo.name}` })).toBeVisible()
  }
}

test.describe('Login e cadastro', () => {
  test('desktop: "Entrar" abre o diálogo na página atual e Esc fecha', async ({
    page,
  }, testInfo) => {
    test.skip(!isDesktop(testInfo.project.name), 'Header só no desktop')
    await openApp(page, '/nft/emerald-ape-042')

    await page.getByRole('link', { name: 'Entrar' }).click()
    await expect(page).toHaveURL(/\/nft\/emerald-ape-042\?conta=entrar$/)
    await expect(authDialog(page)).toBeVisible()
    // A página de trás continua lá (fundo desfocado)
    await expect(
      page.getByRole('heading', { level: 1, name: 'Emerald Ape #042', includeHidden: true }),
    ).toBeAttached()

    await page.keyboard.press('Escape')
    await expect(authDialog(page)).toBeHidden()
    await expect(page).toHaveURL(/\/nft\/emerald-ape-042$/)
  })

  test('valida os campos antes de enviar', async ({ page }) => {
    await openApp(page, '/?conta=entrar')
    await authDialog(page).getByRole('button', { name: 'Entrar', exact: true }).click()

    const email = authDialog(page).getByLabel('E-mail')
    await expect(email).toHaveAttribute('aria-invalid', 'true')
    await expect(email).toBeFocused()
    await expect(authDialog(page).getByText('Digite seu e-mail.')).toBeVisible()
  })

  test('senha errada avisa; certa entra e mantém a sessão no refresh', async ({
    page,
  }, testInfo) => {
    await openApp(page)
    await openLogin(page, testInfo.project.name)

    await fillLogin(page, demo.email, 'SenhaErrada1')
    await expect(authDialog(page).getByRole('alert')).toHaveText('E-mail ou senha incorretos.')

    await fillLogin(page, demo.email, demo.password)
    await expectLoggedIn(page, testInfo.project.name)

    await page.reload()
    await expect(page.locator('#conteudo')).toBeAttached()
    if (isDesktop(testInfo.project.name)) {
      await expect(page.getByRole('button', { name: `Conta de ${demo.name}` })).toBeVisible()
    } else {
      // Logado, o perfil abre direto (sem pedir login)
      await page
        .getByRole('navigation', { name: 'Navegação principal' })
        .getByRole('link', { name: 'Minha conta' })
        .click()
      await expect(page).toHaveURL(/\/perfil$/)
      await expect(authDialog(page)).toBeHidden()
    }
  })

  test('cadastro recusa e-mail em uso e cria a conta com dados novos', async ({ page }) => {
    await openApp(page, '/?conta=cadastro')
    const dialog = authDialog(page)

    await dialog.getByLabel('Nome de usuário').fill('nova_conta')
    await dialog.getByLabel('E-mail').fill(demo.email)
    await dialog.getByLabel('Senha', { exact: true }).fill('Senha1234')
    await dialog.getByLabel('Confirmar senha').fill('Senha9999')
    await dialog.getByRole('button', { name: 'Criar conta', exact: true }).click()
    await expect(dialog.getByText('As senhas não coincidem.')).toBeVisible()

    await dialog.getByLabel('Confirmar senha').fill('Senha1234')
    await dialog.getByRole('button', { name: 'Criar conta', exact: true }).click()
    await expect(
      dialog.getByText('Este e-mail já tem uma conta. Entre ou use outro e-mail.'),
    ).toBeVisible()
    await expect(dialog.getByLabel('E-mail')).toBeFocused()

    await dialog.getByLabel('E-mail').fill('nova@kurio.dev')
    await dialog.getByRole('button', { name: 'Criar conta', exact: true }).click()
    await expect(dialog).toBeHidden()
  })

  test('rota privada pede login e volta para ela depois de entrar', async ({ page }) => {
    await openApp(page, '/perfil')

    await expect(page).toHaveURL(/conta=entrar/)
    await expect(authDialog(page)).toBeVisible()

    await fillLogin(page, demo.email, demo.password)
    await expect(page).toHaveURL(/\/perfil$/)
  })

  test('sessão expirada no meio da compra: pede login e volta para a mesma página', async ({
    page,
  }, testInfo) => {
    await openApp(page, '/?conta=entrar')
    await fillLogin(page, demo.email, demo.password)
    await expect(authDialog(page)).toBeHidden()

    // Espera a página terminar de carregar os dados da conta antes de vencer a sessão:
    // senão a própria busca dos favoritos já descobre a expiração (antes do clique em comprar)
    const favoritesLoaded = page.waitForResponse((response) =>
      response.url().endsWith('/api/favorites'),
    )
    await openApp(page, '/nft/emerald-ape-042')
    await favoritesLoaded
    await page.evaluate(() => window.__KURIO_MOCKS__?.expireSessions())

    const buy = isDesktop(testInfo.project.name) ? 'Comprar' : 'Comprar NFT'
    await page.getByRole('button', { name: buy, exact: true }).click()

    await expect(authDialog(page).getByRole('status')).toHaveText(
      'Sua sessão expirou. Entre de novo para continuar de onde parou.',
    )
    await fillLogin(page, demo.email, demo.password)
    await expect(page).toHaveURL(/\/nft\/emerald-ape-042$/)
  })

  test('itens do carrinho do visitante continuam depois de entrar', async ({ page }, testInfo) => {
    test.skip(!isDesktop(testInfo.project.name), 'Contador do carrinho fica no header do desktop')
    await openApp(page, '/nft/emerald-ape-042')
    await page.getByRole('button', { name: 'Comprar', exact: true }).click()
    await expect(page.getByRole('link', { name: 'Carrinho, 1 item' })).toBeVisible()

    await page.getByRole('link', { name: 'Entrar' }).click()
    await fillLogin(page, demo.email, demo.password)
    await expectLoggedIn(page, testInfo.project.name)
    await expect(page.getByRole('link', { name: 'Carrinho, 1 item' })).toBeVisible()
  })

  test('sair limpa a sessão', async ({ page }, testInfo) => {
    test.skip(!isDesktop(testInfo.project.name), 'Menu da conta fica no header do desktop')
    await openApp(page, '/?conta=entrar')
    await fillLogin(page, demo.email, demo.password)

    await page.getByRole('button', { name: `Conta de ${demo.name}` }).click()
    await page.getByRole('menuitem', { name: 'Sair' }).click()

    await expect(page.getByRole('link', { name: 'Entrar' })).toBeVisible()
    await openApp(page, '/perfil')
    await expect(page).toHaveURL(/conta=entrar/)
  })

  test('mobile: login em tela cheia com link para criar conta', async ({ page }, testInfo) => {
    test.skip(isDesktop(testInfo.project.name), 'Layout de tela cheia é do mobile')
    await openApp(page, '/?conta=entrar')

    await expect(authDialog(page).getByRole('heading', { name: 'Entrar' })).toBeVisible()
    await authDialog(page).getByRole('link', { name: 'Crie uma conta' }).click()
    await expect(page).toHaveURL(/conta=cadastro/)
    await expect(
      authDialog(page).getByRole('heading', { name: 'Criar perfil de colecionador' }),
    ).toBeVisible()
  })
})
