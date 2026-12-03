import { http, HttpResponse, type DefaultBodyType, type PathParams } from 'msw'
import {
  avatarBodySchema,
  changePasswordBodySchema,
  updateProfileBodySchema,
  type Profile,
} from '@/shared/api/contracts/profile'
import type { ApiErrorBody } from '@/shared/api/errors'
import { createSalt, hashPassword, safeEqual } from '../auth/passwords'
import { authenticate, toPublicUser } from '../auth/sessions'
import { getDb, updateDb } from '../db/store'
import type { MockUser } from '../fixtures/users'
import { apiError } from './responses'

type Body<T> = T | ApiErrorBody

const SESSION_REQUIRED = 'Entre na sua conta para ver seu perfil.'

export function toProfile(user: MockUser): Profile {
  return {
    ...toPublicUser(user),
    ensName: user.ensName ?? null,
    walletNickname: user.walletNickname ?? null,
  }
}

function fieldErrors(issues: Array<{ path: PropertyKey[]; message: string }>) {
  return Object.fromEntries(issues.map((issue) => [issue.path.join('.') || 'body', issue.message]))
}

async function readJson(request: Request) {
  return request.json().catch(() => null)
}

/** Usuário logado já como registro editável do banco (null = sem sessão). */
function currentUser(request: Request) {
  const auth = authenticate(request)
  return auth.kind === 'user' ? auth : null
}

export const profileHandlers = [
  http.get<PathParams, DefaultBodyType, Body<Profile>>('/api/profile', ({ request }) => {
    const auth = currentUser(request)
    if (!auth) return apiError('session_invalid', SESSION_REQUIRED)
    return HttpResponse.json<Profile>(toProfile(auth.user))
  }),

  http.patch<PathParams, DefaultBodyType, Body<Profile>>('/api/profile', async ({ request }) => {
    const auth = currentUser(request)
    if (!auth) return apiError('session_invalid', SESSION_REQUIRED)
    const parsed = updateProfileBodySchema.safeParse(await readJson(request))
    if (!parsed.success) {
      return apiError(
        'validation_error',
        'Revise os campos destacados.',
        fieldErrors(parsed.error.issues),
      )
    }
    const body = parsed.data
    const others = getDb().users.filter((user) => user.id !== auth.user.id)
    const conflicts: Record<string, string> = {}
    if (others.some((user) => user.email === body.email)) {
      conflicts.email = 'Este e-mail já é usado por outra conta.'
    }
    if (others.some((user) => user.username.toLowerCase() === body.username.toLowerCase())) {
      conflicts.username = 'Este nome de usuário já está em uso.'
    }
    if (body.ensName && others.some((user) => user.ensName === body.ensName)) {
      conflicts.ensName = 'Este nome ENS já está ligado a outra conta.'
    }
    if (Object.keys(conflicts).length > 0) {
      return apiError('conflict', 'Alguns dados já pertencem a outra conta.', conflicts)
    }

    const profile = updateDb((db) => {
      const user = db.users.find((item) => item.id === auth.user.id)!
      user.displayName = body.displayName
      user.username = body.username
      user.email = body.email
      user.ensName = body.ensName
      user.walletNickname = body.walletNickname || null
      return toProfile(user)
    })
    return HttpResponse.json<Profile>(profile)
  }),

  http.put<PathParams, DefaultBodyType, Body<Profile>>(
    '/api/profile/avatar',
    async ({ request }) => {
      const auth = currentUser(request)
      if (!auth) return apiError('session_invalid', SESSION_REQUIRED)
      const parsed = avatarBodySchema.safeParse(await readJson(request))
      if (!parsed.success) {
        return apiError('validation_error', parsed.error.issues[0]?.message ?? 'Imagem inválida.', {
          avatar: parsed.error.issues[0]?.message ?? 'Imagem inválida.',
        })
      }
      const profile = updateDb((db) => {
        const user = db.users.find((item) => item.id === auth.user.id)!
        user.avatarUrl = parsed.data.dataUrl
        return toProfile(user)
      })
      return HttpResponse.json<Profile>(profile)
    },
  ),

  http.delete<PathParams, DefaultBodyType, Body<Profile>>('/api/profile/avatar', ({ request }) => {
    const auth = currentUser(request)
    if (!auth) return apiError('session_invalid', SESSION_REQUIRED)
    const profile = updateDb((db) => {
      const user = db.users.find((item) => item.id === auth.user.id)!
      user.avatarUrl = null
      return toProfile(user)
    })
    return HttpResponse.json<Profile>(profile)
  }),

  http.post('/api/profile/password', async ({ request }) => {
    const auth = currentUser(request)
    if (!auth) return apiError('session_invalid', SESSION_REQUIRED)
    const parsed = changePasswordBodySchema.safeParse(await readJson(request))
    if (!parsed.success) {
      return apiError(
        'validation_error',
        'Revise os campos da senha.',
        fieldErrors(parsed.error.issues),
      )
    }
    const { currentPassword, newPassword } = parsed.data
    const valid = safeEqual(
      await hashPassword(currentPassword, auth.user.passwordSalt),
      auth.user.passwordHash,
    )
    if (!valid) {
      return apiError('validation_error', 'A senha atual não confere.', {
        currentPassword: 'Senha atual incorreta.',
      })
    }

    const salt = createSalt()
    const hash = await hashPassword(newPassword, salt)
    updateDb((db) => {
      const user = db.users.find((item) => item.id === auth.user.id)!
      user.passwordSalt = salt
      user.passwordHash = hash
      // Por segurança, as outras sessões da conta são encerradas; a atual continua
      db.sessions = db.sessions.filter(
        (session) => session.userId !== user.id || session.token === auth.session.token,
      )
    })
    return new HttpResponse(null, { status: 204 })
  }),
]
