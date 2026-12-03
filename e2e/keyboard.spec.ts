import { expect, openApp, test } from './fixtures'

const isDesktop = (projectName: string) => projectName === 'desktop-chromium'

/** Navegação só com teclado e foco em diálogos (WCAG 2.1.1, 2.4.1, 2.4.3). */
test.describe('Teclado e foco', () => {
  test('"Pular para o conteúdo" é o primeiro item e leva o foco ao conteúdo', async ({ page }) => {
    await openApp(page)
    await page.keyboard.press('Tab')
    const skip = page.getByRole('link', { name: 'Pular para o conteúdo' })
    await expect(skip).toBeFocused()
    await expect(skip).toBeVisible()
    await page.keyboard.press('Enter')
    await expect(page.locator('#conteudo')).toBeFocused()
  })

  test('diálogo de login: foco preso dentro, Esc fecha e devolve o foco', async ({
    page,
  }, testInfo) => {
    test.skip(!isDesktop(testInfo.project.name), 'Botão "Entrar" do header só no desktop')
    await openApp(page)
    const trigger = page.getByRole('link', { name: 'Entrar' })
    await trigger.focus()
    await page.keyboard.press('Enter')

    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect.poll(() => dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true)

    // Tab em volta de todos os controles: o foco nunca sai do diálogo
    for (let step = 0; step < 15; step++) await page.keyboard.press('Tab')
    expect(await dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true)
    for (let step = 0; step < 5; step++) await page.keyboard.press('Shift+Tab')
    expect(await dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true)

    // Num item "em breve" o primeiro Esc fecha só o tooltip (o popup mais interno);
    // por isso o Esc do diálogo sai de um campo
    await dialog.getByLabel('E-mail').focus()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()
  })

  test('login só com teclado: erros anunciados e foco no campo', async ({ page }) => {
    await openApp(page, '/?conta=entrar')
    const dialog = page.getByRole('dialog')
    const email = dialog.getByLabel('E-mail')
    await email.focus()
    await page.keyboard.type('demo@kurio.dev')
    await page.keyboard.press('Enter')
    // Senha vazia: o formulário não envia e leva o foco para o campo com erro
    const password = dialog.getByLabel('Senha', { exact: true })
    await expect(password).toBeFocused()
    await expect(password).toHaveAttribute('aria-invalid', 'true')

    await page.keyboard.type('Kurio2026')
    await page.keyboard.press('Enter')
    await expect(dialog).toBeHidden()
  })

  test('adiciona ao carrinho só com teclado no detalhe', async ({ page }) => {
    await openApp(page, '/nft/emerald-ape-042')
    // Desktop: "Comprar" (adiciona e vai ao carrinho) · mobile: "Adicionar ao carrinho" na barra fixa
    const add = page.getByRole('button', { name: /^(Comprar|Adicionar ao carrinho)$/ })
    await expect(add).toBeVisible()
    await add.focus()
    await page.keyboard.press('Enter')

    await expect
      .poll(() =>
        page.evaluate(async () => {
          const response = await fetch('/api/cart', {
            headers: { 'X-Guest-Id': window.localStorage.getItem('kurio:guest-id') ?? '' },
          })
          return ((await response.json()) as { itemCount: number }).itemCount
        }),
      )
      .toBe(1)
  })
})
