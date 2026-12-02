import { defineConfig, devices } from '@playwright/test'

const PORT = 5180
const isCI = Boolean(process.env.CI)

/**
 * Testes E2E rodam contra o app com a camada de mocks (MSW) ligada.
 * Cada teste abre um contexto novo do navegador: localStorage limpo = banco simulado recém-criado.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  workers: isCI ? 2 : undefined,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'desktop-chromium',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'mobile-chromium',
      use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } },
    },
  ],
  webServer: {
    // --bypass-lock: o Vite 8 bloqueia um segundo dev server do mesmo projeto,
    // e os testes rodam em porta própria mesmo com o `npm run dev` aberto
    command: `npm run dev -- --port ${PORT} --strictPort --bypass-lock`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !isCI,
    timeout: 120_000,
  },
})
