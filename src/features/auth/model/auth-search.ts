import { z } from 'zod'

/**
 * O login e o cadastro abrem como diálogo por cima da página atual, controlados pela URL:
 *   ?conta=entrar | ?conta=cadastro
 *   &voltar=/pagamento   → para onde ir depois de entrar (retorno ao fluxo anterior)
 *   &motivo=...          → por que o login foi pedido (aviso no topo do diálogo)
 * Ficam na rota raiz: qualquer página pode abrir o diálogo sem perder o contexto.
 */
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

export const authReasonMessages: Record<AuthReason, string> = {
  'sessao-expirada': 'Sua sessão expirou. Entre de novo para continuar de onde parou.',
  'login-necessario': 'Entre na sua conta para continuar.',
}
