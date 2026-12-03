import { http, HttpResponse, type DefaultBodyType, type PathParams } from 'msw'
import { loginBodySchema, registerBodySchema, type Session } from '@/shared/api/contracts/auth'
import type { ApiErrorBody } from '@/shared/api/errors'
import { createSalt, hashPassword, safeEqual } from '../auth/passwords'
import {
  authenticate,
  cartOwner,
  createSession,
  endSession,
  mergeGuestCart,
  toPublicUser,
} from '../auth/sessions'
import { getDb, updateDb, type MockSession } from '../db/store'
import type { MockUser } from '../fixtures/users'
import { apiError } from './responses'

type Body<T> = T | ApiErrorBody

function toSessionBody(user: MockUser, session: MockSession): Session {
  return {
    user: toPublicUser(user),
    token: session.token,
    expiresAt: new Date(session.expiresAt).toISOString(),
  }
}

function fieldErrors(issues: Array<{ path: PropertyKey[]; message: string }>) {
  return Object.fromEntries(issues.map((issue) => [issue.path.join('.') || 'body', issue.message]))
}

async function readJson(request: Request) {
  return request.json().catch(() => null)
}

export const authHandlers = [
  http.post<PathParams, DefaultBodyType, Body<Session>>(
    '/api/auth/register',
    async ({ request }) => {
      const parsed = registerBodySchema.safeParse(await readJson(request))
      if (!parsed.success) {
        return apiError(
          'validation_error',
          'Revise os campos destacados.',
          fieldErrors(parsed.error.issues),
        )
      }
      const { username, email, password } = parsed.data
      const db = getDb()

      const conflicts: Record<string, string> = {}
      if (db.users.some((user) => user.email === email)) {
        conflicts.email = 'Este e-mail já tem uma conta. Entre ou use outro e-mail.'
      }
      if (db.users.some((user) => user.username.toLowerCase() === username.toLowerCase())) {
        conflicts.username = 'Este nome de usuário já está em uso.'
      }
      if (Object.keys(conflicts).length > 0) {
        return apiError('conflict', 'Já existe uma conta com esses dados.', conflicts)
      }

      const salt = createSalt()
      const user: MockUser = {
        id: `u-${crypto.randomUUID().slice(0, 8)}`,
        username,
        email,
        displayName: username,
        avatarUrl: null,
        createdAt: new Date().toISOString(),
        passwordHash: await hashPassword(password, salt),
        passwordSalt: salt,
      }
      const guestOwner = cartOwner(request, { kind: 'anonymous' })
      updateDb((draft) => {
        draft.users.push(user)
        mergeGuestCart(draft, guestOwner, user.id)
      })
      return HttpResponse.json<Session>(toSessionBody(user, createSession(user.id)), {
        status: 201,
      })
    },
  ),

  http.post<PathParams, DefaultBodyType, Body<Session>>('/api/auth/login', async ({ request }) => {
    const parsed = loginBodySchema.safeParse(await readJson(request))
    if (!parsed.success) {
      return apiError(
        'validation_error',
        'Revise os campos destacados.',
        fieldErrors(parsed.error.issues),
      )
    }
    const { email, password } = parsed.data
    const user = getDb().users.find((item) => item.email === email)
    // Mesma resposta para e-mail inexistente e senha errada (não revela quem tem conta)
    const valid =
      user !== undefined &&
      safeEqual(await hashPassword(password, user.passwordSalt), user.passwordHash)
    if (!user || !valid) return apiError('invalid_credentials', 'E-mail ou senha incorretos.')

    const guestOwner = cartOwner(request, { kind: 'anonymous' })
    updateDb((draft) => mergeGuestCart(draft, guestOwner, user.id))
    return HttpResponse.json<Session>(toSessionBody(user, createSession(user.id)))
  }),

  http.get<PathParams, DefaultBodyType, Body<Session>>('/api/auth/session', ({ request }) => {
    const auth = authenticate(request)
    if (auth.kind !== 'user')
      return apiError('session_invalid', 'Sua sessão expirou. Entre de novo.')
    return HttpResponse.json<Session>(toSessionBody(auth.user, auth.session))
  }),

  http.post('/api/auth/logout', ({ request }) => {
    const auth = authenticate(request)
    if (auth.kind === 'user') endSession(auth.session.token)
    // Sair sempre "funciona": mesmo com sessão já vencida, o app limpa o estado local
    return new HttpResponse(null, { status: 204 })
  }),
]
