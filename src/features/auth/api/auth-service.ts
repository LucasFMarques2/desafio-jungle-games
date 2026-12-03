import {
  sessionSchema,
  type LoginBody,
  type RegisterBody,
  type Session,
} from '@/shared/api/contracts/auth'
import { parseResponse } from '@/shared/api/parse-response'
import { apiClient } from '@/shared/lib/http/api-client'

export async function fetchSession(signal?: AbortSignal): Promise<Session> {
  const { data } = await apiClient.get('/auth/session', { signal })
  return parseResponse(sessionSchema, data)
}

export async function login(body: LoginBody): Promise<Session> {
  const { data } = await apiClient.post('/auth/login', body)
  return parseResponse(sessionSchema, data)
}

export async function register(body: RegisterBody): Promise<Session> {
  const { data } = await apiClient.post('/auth/register', body)
  return parseResponse(sessionSchema, data)
}

export async function logout(): Promise<void> {
  await apiClient.post('/auth/logout')
}
