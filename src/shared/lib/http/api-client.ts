import axios from 'axios'
import { env } from '@/shared/config/env'

/**
 * Único cliente HTTP da aplicação. Todas as chamadas REST passam por aqui.
 * Interceptors de sessão e a normalização de erros entram na etapa de autenticação.
 */
export const apiClient = axios.create({
  baseURL: env.apiUrl,
  timeout: 10_000,
  headers: { 'Content-Type': 'application/json' },
})
