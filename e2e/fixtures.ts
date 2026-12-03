import { test as base, expect, type Page } from '@playwright/test'

/** Mesmo formato de src/mocks/config.ts (os testes não importam código do app). */
export interface MockConfig {
  latency: 'none' | 'fast' | 'slow' | 'variable' | 'out-of-order'
  failure: 'none' | 'offline' | 'timeout' | 'server-error' | 'service-unavailable'
  failurePath: string
  seed: number
  scenario: 'default' | 'catalog-empty' | 'payment-refused' | 'wallet-rejected' | 'order-timeout'
  showPanel: boolean
}

const MOCK_CONFIG_STORAGE_KEY = 'kurio:mock-config'

/** Padrão dos testes: sem atraso, sem falhas e sem o painel de mocks na tela. */
const defaultTestMockConfig: MockConfig = {
  latency: 'none',
  failure: 'none',
  failurePath: '/api',
  seed: 1,
  scenario: 'default',
  showPanel: false,
}

interface Fixtures {
  /** Sobrescreve a configuração de mocks: test.use({ mockConfig: { latency: 'slow' } }) */
  mockConfig: Partial<MockConfig>
}

export const test = base.extend<Fixtures>({
  mockConfig: [{}, { option: true }],
  page: async ({ page, mockConfig }, use) => {
    const config = { ...defaultTestMockConfig, ...mockConfig }
    // Roda antes de qualquer script da página, em toda navegação
    await page.addInitScript(
      ({ key, value }) => window.localStorage.setItem(key, value),
      { key: MOCK_CONFIG_STORAGE_KEY, value: JSON.stringify(config) },
    )
    await use(page)
  },
})

/** Abre uma rota e espera o app renderizar (o MSW sobe antes do React). */
export async function openApp(page: Page, path = '/') {
  await page.goto(path)
  await expect(page.locator('#conteudo')).toBeAttached()
}

export { expect }
