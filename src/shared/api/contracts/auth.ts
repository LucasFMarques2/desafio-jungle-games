import { z } from 'zod'

/**
 * Contrato de conta e sessão (documentado no ARCHITECTURE.md).
 * As mesmas regras validam o formulário no app e o corpo no servidor simulado.
 */

export const usernameSchema = z
  .string()
  .trim()
  .min(3, 'Use pelo menos 3 caracteres.')
  .max(24, 'Use no máximo 24 caracteres.')
  .regex(/^[a-z0-9_.]+$/i, 'Use só letras, números, ponto ou _.')

export const emailSchema = z
  .string()
  .trim()
  .min(1, 'Digite seu e-mail.')
  .toLowerCase()
  .pipe(z.email({ error: 'Digite um e-mail válido, como nome@exemplo.com.' }))

export const passwordSchema = z
  .string()
  .min(8, 'Use pelo menos 8 caracteres.')
  .max(72, 'Use no máximo 72 caracteres.')
  .regex(/[a-z]/i, 'Inclua pelo menos uma letra.')
  .regex(/\d/, 'Inclua pelo menos um número.')

export const userSchema = z.object({
  id: z.string(),
  username: z.string(),
  email: z.string(),
  displayName: z.string(),
  avatarUrl: z.string().nullable(),
  createdAt: z.iso.datetime(),
})
export type User = z.infer<typeof userSchema>

/** Resposta de login, cadastro e consulta da sessão. */
export const sessionSchema = z.object({
  user: userSchema,
  /** Token enviado em Authorization: Bearer (ver política de sessão no ARCHITECTURE.md) */
  token: z.string(),
  expiresAt: z.iso.datetime(),
})
export type Session = z.infer<typeof sessionSchema>

export const loginBodySchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Digite sua senha.'),
})
export type LoginBody = z.infer<typeof loginBodySchema>

export const registerBodySchema = z.object({
  username: usernameSchema,
  email: emailSchema,
  password: passwordSchema,
})
export type RegisterBody = z.infer<typeof registerBodySchema>

/* ---------- Favoritos ---------- */

export const favoritesSchema = z.object({ nftIds: z.array(z.string()) })
export type Favorites = z.infer<typeof favoritesSchema>
