import { expect, openApp, test } from './fixtures'

const isDesktop = (projectName: string) => projectName === 'desktop-chromium'

test.describe('Layout base', () => {
  test('desktop: menu marca a seção ativa conforme a tela', async ({ page }, testInfo) => {
    test.skip(!isDesktop(testInfo.project.name), 'Header completo só no desktop')
    await openApp(page)

    const nav = page.getByRole('navigation', { name: 'Principal' })
    await expect(nav.getByRole('link', { name: 'Início' })).toHaveAttribute('aria-current', 'page')

    await page.getByRole('link', { name: 'Carrinho' }).click()
    await expect(page).toHaveURL(/\/carrinho$/)
    await expect(nav.getByRole('link', { name: 'Mercado' })).toHaveAttribute('aria-current', 'page')
  })

  test('tablet: menu abre em drawer com foco controlado', async ({ page }, testInfo) => {
    test.skip(!isDesktop(testInfo.project.name), 'Viewport de tablet ajustado no projeto desktop')
    await page.setViewportSize({ width: 768, height: 1024 })
    await openApp(page)

    const trigger = page.getByRole('button', { name: 'Abrir menu' })
    await trigger.click()

    const drawer = page.getByRole('dialog')
    await expect(drawer).toBeVisible()
    await expect.poll(() => drawer.evaluate((el) => el.contains(document.activeElement))).toBe(true)
    await expect(drawer.getByRole('link', { name: 'Início' })).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(drawer).toBeHidden()
    await expect(trigger).toBeFocused()
  })

  test('mobile: barra inferior navega e marca a página atual', async ({ page }, testInfo) => {
    test.skip(isDesktop(testInfo.project.name), 'Barra inferior só no mobile')
    await openApp(page)

    const bar = page.getByRole('navigation', { name: 'Navegação principal' })
    await expect(bar.getByRole('link', { name: 'Início' })).toHaveAttribute('aria-current', 'page')

    await bar.getByRole('link', { name: 'Carrinho' }).click()
    await expect(page).toHaveURL(/\/carrinho$/)
    await expect(bar.getByRole('link', { name: 'Carrinho' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  test('link "Pular para o conteúdo" leva o foco ao conteúdo principal', async ({ page }) => {
    await openApp(page)

    await page.keyboard.press('Tab')
    const skipLink = page.getByRole('link', { name: 'Pular para o conteúdo' })
    await expect(skipLink).toBeFocused()

    await page.keyboard.press('Enter')
    await expect(page.locator('#conteudo')).toBeFocused()
  })

  test('itens fora do escopo avisam "em breve" e não navegam', async ({ page }) => {
    await openApp(page)

    const item = page.getByRole('button', { name: 'Central de ajuda (em breve)' })
    await expect(item).toHaveAttribute('aria-disabled', 'true')

    await item.focus()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/$/)
  })

  test('newsletter valida o e-mail e não simula inscrição', async ({ page }) => {
    await openApp(page)

    const input = page.getByLabel('Seu e-mail')
    await input.fill('email-invalido')
    await input.press('Enter')
    await expect(page.getByRole('alert')).toHaveText('Informe um e-mail válido.')
    await expect(input).toHaveAttribute('aria-invalid', 'true')

    await input.fill('colecionador@kurio.dev')
    await input.press('Enter')
    await expect(
      page.getByText('As inscrições na newsletter ainda não estão abertas.'),
    ).toBeVisible()
    await expect(input).not.toHaveAttribute('aria-invalid', 'true')
  })

  test('rota inexistente mostra a página 404', async ({ page }) => {
    await openApp(page, '/rota-que-nao-existe')
    await expect(page.getByRole('heading', { name: 'Página não encontrada' })).toBeVisible()
  })
})
