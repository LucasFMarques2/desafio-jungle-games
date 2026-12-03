import axios, { isAxiosError } from 'axios'
import { toApiError } from '@/shared/api/errors'
import { env } from '@/shared/config/env'
import {
  emitSessionEvent,
  getGuestId,
  getSessionToken,
  setSessionToken,
} from '@/shared/lib/session/session-store'

/**
 * Único cliente HTTP da aplicação. Todas as chamadas REST passam por aqui.
 * - envia o token da sessão e o id de visitante (carrinho de quem não entrou);
 * - toda falha sai como ApiError (contrato tipado);
 * - 401 session_invalid com token = sessão expirou: limpa o token e avisa o app.
 */
export const apiClient = axios.create({
  baseURL: env.apiUrl,
  timeout: 10_000,
  headers: { 'Content-Type': 'application/json' },
})

apiClient.interceptors.request.use((config) => {
  const token = getSessionToken()
  if (token) config.headers.set('Authorization', `Bearer ${token}`)
  config.headers.set('X-Guest-Id', getGuestId())
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const apiError = toApiError(error)
    const sentToken = isAxiosError(error) ? error.config?.headers?.Authorization : undefined
    // Só conta como expiração se a requisição levava o token que ainda está ativo
    // (evita que uma resposta atrasada de outra sessão derrube a sessão atual)
    if (
      apiError.kind === 'session_invalid' &&
      typeof sentToken === 'string' &&
      sentToken === `Bearer ${getSessionToken()}`
    ) {
      setSessionToken(null)
      emitSessionEvent({ type: 'expired' })
    }
    return Promise.reject(apiError)
  },
)
