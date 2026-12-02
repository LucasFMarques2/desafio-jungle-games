import axios from 'axios'
import { toApiError } from '@/shared/api/errors'
import { env } from '@/shared/config/env'

/**
 * Único cliente HTTP da aplicação. Todas as chamadas REST passam por aqui.
 * Toda falha sai como ApiError (contrato tipado); interceptors de sessão entram na etapa 3.
 */
export const apiClient = axios.create({
  baseURL: env.apiUrl,
  timeout: 10_000,
  headers: { 'Content-Type': 'application/json' },
})

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => Promise.reject(toApiError(error)),
)
