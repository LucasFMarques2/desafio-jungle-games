import type { Page } from '@playwright/test'
import { expect, openApp, test } from './fixtures'

/** Credenciais fictícias do seed (README) */
const DEMO = { email: 'demo@kurio.dev', password: 'Kurio2026' }
const ANA = { email: 'ana@kurio.dev', password: 'Kurio2026' }
const ANA_PRIMARY = '0xB37d4E9a1C6f2B8e5D0a3F7c9E1b4A6d8C2f50D9'

async function openWallets(page: Page, credentials: { email: string; password: string }) {
  await openApp(page)
  await page.evaluate(async (body) => {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const { token } = (await response.json()) as { token: string }
    window.localStorage.setItem('kurio:session-token', token)
  }, credentials)
  await openApp(page, '/carteiras')
  await expect(page.getByRole('heading', { name: 'Carteira principal' })).toBeVisible()
}

const section = (page: Page, name: string) => page.getByRole('region', { name })
const form = (page: Page, name: string) => page.getByRole('form', { name })

test.describe('Carteiras', () => {
  test('mostra a principal e a secundária cadastradas', async ({ page }) => {
    await openWallets(page, DEMO)
    const primary = section(page, 'Carteira principal')
    await expect(primary.getByText('Ethereum · MetaMask')).toBeVisible()
    await expect(primary.getByText('colecionador.eth')).toBeVisible()
    await expect(
      section(page, 'Carteira secundária').getByText('Polygon · Coinbase Wallet'),
    ).toBeVisible()
  })

  test('edita a principal com validação do endereço e do ENS', async ({ page }) => {
    await openWallets(page, DEMO)
    await page.getByRole('button', { name: 'Editar carteira principal' }).click()
    const edit = form(page, 'Carteira principal')

    const address = edit.getByLabel('Endereço da carteira')
    await address.fill('0x123')
    await edit.getByLabel('Nome ENS').fill('x')
    await edit.getByRole('button', { name: 'Salvar carteira' }).click()
    await expect(address).toHaveAttribute('aria-invalid', 'true')
    await expect(address).toBeFocused()
    await expect(edit.getByText(/0x seguido de 40/)).toBeVisible()

    await address.fill('0x1234567890abcdef1234567890abcdef12345678')
    await edit.getByLabel('Nome ENS').fill('novo-cofre')
    await edit.getByLabel('Apelido da carteira').fill('Cofre novo')
    await edit.getByRole('button', { name: 'Salvar carteira' }).click()
    await expect(page.getByText('Carteira atualizada.')).toBeVisible()

    await page.reload()
    await expect(page.locator('#conteudo')).toBeAttached()
    const primary = section(page, 'Carteira principal')
    await expect(primary.getByText('Cofre novo')).toBeVisible()
    await expect(primary.getByText('novo-cofre.eth')).toBeVisible()
  })

  test('adiciona a secundária; igual à principal é recusada', async ({ page }) => {
    await openWallets(page, ANA)
    await expect(
      section(page, 'Carteira secundária').getByText(/ainda não adicionou/),
    ).toBeVisible()
    await page.getByRole('button', { name: 'Adicionar carteira secundária' }).click()
    const add = form(page, 'Carteira secundária')

    await add.getByLabel('Igual à carteira principal').check()
    await expect(add.getByRole('combobox', { name: /^Rede/ })).toHaveValue('ethereum')
    await expect(add.getByRole('combobox', { name: /^Tipo de carteira/ })).toHaveValue(
      'walletconnect',
    )

    await add.getByLabel('Endereço da carteira').fill(ANA_PRIMARY)
    await add.getByRole('button', { name: 'Salvar carteira' }).click()
    await expect(
      add.getByText('A carteira secundária precisa ser diferente da principal.'),
    ).toBeVisible()

    await add.getByLabel('Endereço da carteira').fill('0x2222222222222222222222222222222222222222')
    await add.getByRole('button', { name: 'Salvar carteira' }).click()
    await expect(page.getByText('Carteira adicionada.')).toBeVisible()
    await expect(
      section(page, 'Carteira secundária').getByText('Ethereum · WalletConnect'),
    ).toBeVisible()
  })

  test('Solana valida o endereço base58 e esconde o ENS', async ({ page }) => {
    await openWallets(page, ANA)
    await page.getByRole('button', { name: 'Adicionar carteira secundária' }).click()
    const add = form(page, 'Carteira secundária')
    await add.getByRole('combobox', { name: /^Rede/ }).selectOption('solana')
    await add.getByRole('combobox', { name: /^Tipo de carteira/ }).selectOption('walletconnect')
    await expect(add.getByLabel('Nome ENS')).toHaveCount(0)

    await add.getByLabel('Endereço da carteira').fill('0x2222222222222222222222222222222222222222')
    await add.getByRole('button', { name: 'Salvar carteira' }).click()
    await expect(add.getByText(/Endereço Solana inválido/)).toBeVisible()

    await add.getByLabel('Endereço da carteira').fill('7EcDhSYGxXyscszYEp35KHN8vvw3svAuLKTzXwCFLtV')
    await add.getByRole('button', { name: 'Salvar carteira' }).click()
    await expect(page.getByText('Carteira adicionada.')).toBeVisible()
  })
})
