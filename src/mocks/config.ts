import { z } from 'zod'

/**
 * Configuração da camada de mocks. Fica no localStorage para valer em todas as abas e sobreviver a refresh.
 * O painel de mocks e os testes Playwright alteram este mesmo objeto, então os cenários são reproduzíveis.
 */
export const MOCK_CONFIG_STORAGE_KEY = 'kurio:mock-config'

export const latencyModes = ['none', 'fast', 'slow', 'variable', 'out-of-order'] as const
export const failureModes = [
  'none',
  'offline',
  'timeout',
  'server-error',
  'service-unavailable',
] as const

/** Cenários de negócio: cada etapa acrescenta os seus (cupom expirado, pagamento recusado...). */
export const mockScenarios = [
  'default',
  'catalog-empty',
  /** A carteira recusa o pagamento: o pedido termina "recusado" */
  'payment-refused',
  /** O usuário recusa a conexão na carteira */
  'wallet-rejected',
  /** O pedido é criado, mas a resposta se perde (503): o app repete com a mesma Idempotency-Key */
  'order-timeout',
] as const

export type LatencyMode = (typeof latencyModes)[number]
export type MockScenario = (typeof mockScenarios)[number]
export type FailureMode = (typeof failureModes)[number]

export const mockConfigSchema = z.object({
  latency: z.enum(latencyModes).catch('fast'),
  failure: z.enum(failureModes).catch('none'),
  /** Só as rotas que começam com este caminho falham (ex.: "/api/nfts") */
  failurePath: z.string().catch('/api'),
  /** Semente da latência variável: mesma semente, mesma sequência de atrasos */
  seed: z.number().int().catch(1),
  scenario: z.enum(mockScenarios).catch('default'),
  showPanel: z.boolean().catch(true),
})

export type MockConfig = z.infer<typeof mockConfigSchema>

export const defaultMockConfig: MockConfig = mockConfigSchema.parse({})

let current: MockConfig = load()
const listeners = new Set<() => void>()

function load(): MockConfig {
  try {
    const raw = window.localStorage.getItem(MOCK_CONFIG_STORAGE_KEY)
    return raw ? mockConfigSchema.parse(JSON.parse(raw)) : defaultMockConfig
  } catch {
    return defaultMockConfig
  }
}

function save(config: MockConfig) {
  try {
    window.localStorage.setItem(MOCK_CONFIG_STORAGE_KEY, JSON.stringify(config))
  } catch {
    // Armazenamento indisponível (modo privado): a configuração vale só nesta sessão
  }
}

export function getMockConfig(): MockConfig {
  return current
}

export function setMockConfig(patch: Partial<MockConfig>) {
  current = mockConfigSchema.parse({ ...current, ...patch })
  save(current)
  listeners.forEach((listener) => listener())
}

export function resetMockConfig() {
  setMockConfig(defaultMockConfig)
}

export function subscribeMockConfig(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
