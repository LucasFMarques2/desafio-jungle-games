import axios, { isAxiosError } from 'axios'
import { toApiError } from '@/shared/api/errors'
import { env } from '@/shared/config/env'
import {
  emitSessionEvent,
  getGuestId,
  getSessionToken,
  setSessionToken,
} from '@/shared/lib/session/session-store'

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
