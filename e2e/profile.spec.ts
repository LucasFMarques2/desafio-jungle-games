import type { Page } from '@playwright/test'
import { expect, openApp, test } from './fixtures'

/** Credenciais fictícias do seed (README) */
const DEMO = { email: 'demo@kurio.dev', password: 'Kurio2026' }
const NEW_PASSWORD = 'Kurio2027'

/** PNG 1×1 para o teste de avatar */
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)

async function openProfile(page: Page) {
  await openApp(page)
  await page.evaluate(async (credentials) => {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    })
    const { token } = (await response.json()) as { token: string }
    window.localStorage.setItem('kurio:session-token', token)
  }, DEMO)
  await openApp(page, '/perfil')
  await expect(form(page).getByLabel('Nome de exibição')).toHaveValue('Colecionador Demo')
}

const form = (page: Page) => page.getByRole('form', { name: 'Perfil do colecionador' })
const save = (page: Page) => form(page).getByRole('button', { name: 'Salvar' })

async function loginStatus(page: Page, password: string) {
  return page.evaluate(
    async (body) =>
      (
        await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        })
      ).status,
    { email: DEMO.email, password },
  )
}

test.describe('Perfil', () => {
  test('sem login, abre o login e volta para o perfil', async ({ page }) => {
    await openApp(page, '/perfil')
    await expect(page.getByRole('dialog')).toBeVisible()
    await expect(page).toHaveURL(/conta=entrar/)
  })

  test('carrega os dados e salva a edição (sobrevive ao refresh)', async ({ page }) => {
    await openProfile(page)
    await expect(form(page).getByLabel('Nome ENS')).toHaveValue('colecionador')
    await expect(form(page).getByLabel('Apelido da carteira')).toHaveValue('Cofre principal')

    await form(page).getByLabel('Nome de exibição').fill('Demo Renomeado')
    await form(page).getByLabel('Nome ENS').fill('renomeado')
    await save(page).click()
    await expect(page.getByText('Perfil atualizado.')).toBeVisible()

    await page.reload()
    await expect(page.locator('#conteudo')).toBeAttached()
    await expect(form(page).getByLabel('Nome de exibição')).toHaveValue('Demo Renomeado')
    await expect(form(page).getByLabel('Nome ENS')).toHaveValue('renomeado')
  })

  test('valida os campos e mostra conflitos da API', async ({ page }) => {
    await openProfile(page)
    const displayName = form(page).getByLabel('Nome de exibição')
    await displayName.fill('')
    await form(page).getByLabel('E-mail').fill('sem-arroba')
    await save(page).click()
    await expect(displayName).toHaveAttribute('aria-invalid', 'true')
    await expect(displayName).toBeFocused()
    await expect(form(page).getByLabel('E-mail')).toHaveAttribute('aria-invalid', 'true')

    await displayName.fill('Colecionador Demo')
    await form(page).getByLabel('E-mail').fill('demo@kurio.dev')
    await form(page).getByLabel('Nome de usuário').fill('ana')
    await save(page).click()
    await expect(form(page).getByText('Este nome de usuário já está em uso.')).toBeVisible()
    await expect(form(page).getByLabel('Nome de usuário')).toBeFocused()
  })

  test('troca de senha: confirmação, senha atual errada e sucesso', async ({ page }) => {
    await openProfile(page)
    const current = form(page).getByLabel('Senha atual', { exact: true })
    const next = form(page).getByLabel('Nova senha', { exact: true })
    const confirm = form(page).getByLabel('Confirmar nova senha', { exact: true })

    await current.fill('SenhaErrada1')
    await next.fill(NEW_PASSWORD)
    await confirm.fill('Diferente1')
    await save(page).click()
    await expect(confirm).toHaveAttribute('aria-invalid', 'true')

    await confirm.fill(NEW_PASSWORD)
    await save(page).click()
    await expect(form(page).getByText('Senha atual incorreta.')).toBeVisible()
    await expect(current).toBeFocused()

    await current.fill(DEMO.password)
    await save(page).click()
    await expect(page.getByText('Perfil e senha atualizados.')).toBeVisible()
    await expect(current).toHaveValue('')

    expect(await loginStatus(page, DEMO.password)).toBe(401)
    expect(await loginStatus(page, NEW_PASSWORD)).toBe(200)
  })

  test('avatar: envia, aparece e remove; arquivo inválido avisa', async ({ page }) => {
    await openProfile(page)
    const input = page.locator('input[type="file"]')

    await input.setInputFiles({
      name: 'nota.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('oi'),
    })
    await expect(page.getByRole('alert').filter({ hasText: 'PNG, JPG ou WebP' })).toBeVisible()

    await input.setInputFiles({ name: 'avatar.png', mimeType: 'image/png', buffer: TINY_PNG })
    await expect(page.getByRole('img', { name: 'Avatar de Colecionador Demo' })).toBeVisible()

    await page.getByRole('button', { name: 'Remover' }).click()
    await expect(page.getByRole('img', { name: 'Sem avatar' })).toBeVisible()
  })

  test('menu "Meu perfil" leva às carteiras e "Sair" encerra a sessão', async ({ page }) => {
    await openProfile(page)
    const nav = page.getByRole('navigation', { name: 'Meu perfil' })
    await expect(nav.getByRole('link', { name: 'Dados do perfil' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    // Só o botão visível no tamanho de tela atual entra na árvore de acessibilidade
    await page.getByRole('button', { name: 'Sair' }).click()
    await expect(page).toHaveURL(/\/(\?.*)?$/)
    const token = await page.evaluate(() => window.localStorage.getItem('kurio:session-token'))
    expect(token).toBeNull()
  })
})
