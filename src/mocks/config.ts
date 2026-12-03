import { z } from 'zod'

export const MOCK_CONFIG_STORAGE_KEY = 'kurio:mock-config'

export const latencyModes = ['none', 'fast', 'slow', 'variable', 'out-of-order'] as const
export const failureModes = [
  'none',
  'offline',
  'timeout',
  'server-error',
  'service-unavailable',
] as const

export const mockScenarios = [
  'default',
  'catalog-empty',
  'payment-refused',
  'wallet-rejected',
  'order-timeout',
] as const

export type LatencyMode = (typeof latencyModes)[number]
export type MockScenario = (typeof mockScenarios)[number]
export type FailureMode = (typeof failureModes)[number]

export const mockConfigSchema = z.object({
  latency: z.enum(latencyModes).catch('fast'),
  failure: z.enum(failureModes).catch('none'),
  failurePath: z.string().catch('/api'),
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

function save(config: MockConfig): boolean {
  try {
    window.localStorage.setItem(MOCK_CONFIG_STORAGE_KEY, JSON.stringify(config))
    return true
  } catch {
    return false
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
