import { z } from 'zod'

export const authDialogModes = ['entrar', 'cadastro'] as const
export const authReasons = ['sessao-expirada', 'login-necessario'] as const

export type AuthDialogMode = (typeof authDialogModes)[number]
export type AuthReason = (typeof authReasons)[number]

export const authSearchSchema = z.object({
  conta: z.enum(authDialogModes).optional().catch(undefined),
  voltar: z.string().max(500).optional().catch(undefined),
  motivo: z.enum(authReasons).optional().catch(undefined),
})

export const AUTH_SEARCH_KEYS = ['conta', 'voltar', 'motivo'] as const

export const SESSION_EXPIRED_MESSAGE =
  'Sua sessão expirou. Entre de novo para continuar de onde parou.'
