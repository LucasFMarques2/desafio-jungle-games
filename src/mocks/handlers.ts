import { http, HttpResponse } from 'msw'

/**
 * Handlers REST por feature são registrados aqui conforme cada etapa é construída.
 */
export const handlers = [http.get('/api/health', () => HttpResponse.json({ status: 'ok' }))]
