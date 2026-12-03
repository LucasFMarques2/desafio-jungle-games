import { z } from 'zod'
import { emailSchema, passwordSchema, userSchema, usernameSchema } from './auth'

/**
 * Perfil do colecionador (documentado no ARCHITECTURE.md).
 *   GET    /api/profile                dados da conta
 *   PATCH  /api/profile                atualiza (409 se usuário ou e-mail já existem)
 *   PUT    /api/profile/avatar         troca o avatar (imagem já reduzida no app, em data URL)
 *   DELETE /api/profile/avatar         remove o avatar
 *   POST   /api/profile/password       troca a senha (422 se a atual estiver errada)
 */

export const ENS_SUFFIX = '.eth'

export const profileSchema = userSchema.extend({
  /** Nome ENS completo ("colecionador.eth") ou null */
  ensName: z.string().nullable(),
  /** Como a carteira principal aparece para o colecionador */
  walletNickname: z.string().nullable(),
})
export type Profile = z.infer<typeof profileSchema>

export const displayNameSchema = z
  .string()
  .trim()
  .min(2, 'Use pelo menos 2 caracteres.')
  .max(40, 'Use no máximo 40 caracteres.')

/** Só a parte antes do ".eth" (o sufixo é fixo no campo) */
export const ensLabelSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9-]{3,32}$/, 'Use de 3 a 32 letras, números ou hífen.')

export const updateProfileBodySchema = z.object({
  displayName: displayNameSchema,
  username: usernameSchema,
  email: emailSchema,
  ensName: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]{3,32}\.eth$/, 'Use um nome como colecionador.eth.')
    .nullable(),
  walletNickname: z.string().trim().max(32, 'Use no máximo 32 caracteres.').nullable(),
})
export type UpdateProfileBody = z.infer<typeof updateProfileBodySchema>

export const AVATAR_MAX_DATA_URL_LENGTH = 300_000

export const avatarBodySchema = z.object({
  dataUrl: z
    .string()
    .regex(
      /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/,
      'Envie uma imagem PNG, JPG ou WebP.',
    )
    .max(AVATAR_MAX_DATA_URL_LENGTH, 'Imagem muito grande.'),
})
export type AvatarBody = z.infer<typeof avatarBodySchema>

export const changePasswordBodySchema = z
  .object({
    currentPassword: z.string().min(1, 'Digite sua senha atual.'),
    newPassword: passwordSchema,
  })
  .refine((value) => value.currentPassword !== value.newPassword, {
    path: ['newPassword'],
    message: 'A nova senha precisa ser diferente da atual.',
  })
export type ChangePasswordBody = z.infer<typeof changePasswordBodySchema>
