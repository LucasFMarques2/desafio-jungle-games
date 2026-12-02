import { z } from 'zod'

const envSchema = z.object({
  VITE_API_URL: z.string().min(1).default('/api'),
  VITE_SOCKET_URL: z.string().optional(),
  VITE_ENABLE_MOCKS: z.enum(['true', 'false']).default('true'),
})

const parsed = envSchema.parse(import.meta.env)

export const env = {
  apiUrl: parsed.VITE_API_URL,
  /** Sem valor definido, o Socket.IO conecta na mesma origem da aplicação */
  socketUrl: parsed.VITE_SOCKET_URL || window.location.origin,
  enableMocks: parsed.VITE_ENABLE_MOCKS === 'true',
} as const
