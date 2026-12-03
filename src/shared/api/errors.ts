import { isAxiosError, isCancel } from 'axios'
import { z } from 'zod'

/**
 * Contrato de erro de todas as respostas REST (documentado no ARCHITECTURE.md):
 * { "error": { "code": "...", "message": "...", "fields": { "campo": "mensagem" } } }
 */
export const apiErrorCodes = [
  'validation_error',
  /** E-mail ou senha incorretos no login (diferente de sessão expirada) */
  'invalid_credentials',
  'session_invalid',
  'forbidden',
  'not_found',
  'conflict',
  'availability_conflict',
  'transient_failure',
] as const

export type ApiErrorCode = (typeof apiErrorCodes)[number]

export const apiErrorStatus: Record<ApiErrorCode, number> = {
  validation_error: 422,
  invalid_credentials: 401,
  session_invalid: 401,
  forbidden: 403,
  not_found: 404,
  conflict: 409,
  availability_conflict: 409,
  transient_failure: 503,
}

export const apiErrorBodySchema = z.object({
  error: z.object({
    code: z.enum(apiErrorCodes),
    message: z.string(),
    fields: z.record(z.string(), z.string()).optional(),
  }),
})

export type ApiErrorBody = z.infer<typeof apiErrorBodySchema>

/** Erros que não vêm do contrato: falhas de transporte. */
export type TransportErrorKind = 'network_error' | 'timeout' | 'canceled' | 'unknown'

export type ApiErrorKind = ApiErrorCode | TransportErrorKind

/** Erro normalizado que chega às camadas de estado e interface. */
export class ApiError extends Error {
  readonly kind: ApiErrorKind
  readonly status: number | null
  readonly fields: Readonly<Record<string, string>>

  constructor(params: {
    kind: ApiErrorKind
    message: string
    status?: number | null
    fields?: Record<string, string>
    cause?: unknown
  }) {
    super(params.message, { cause: params.cause })
    this.name = 'ApiError'
    this.kind = params.kind
    this.status = params.status ?? null
    this.fields = params.fields ?? {}
  }

  /** Falhas transitórias podem ser repetidas; erros 4xx do contrato, não. */
  get isRetryable(): boolean {
    return (
      this.kind === 'network_error' ||
      this.kind === 'timeout' ||
      this.kind === 'transient_failure' ||
      (this.status !== null && this.status >= 500)
    )
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error

  if (isCancel(error)) {
    return new ApiError({ kind: 'canceled', message: 'Requisição cancelada.', cause: error })
  }

  if (isAxiosError(error)) {
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return new ApiError({
        kind: 'timeout',
        message: 'O servidor demorou para responder. Tente novamente.',
        cause: error,
      })
    }

    if (!error.response) {
      return new ApiError({
        kind: 'network_error',
        message: 'Sem conexão com o servidor. Verifique sua internet e tente novamente.',
        cause: error,
      })
    }

    const parsed = apiErrorBodySchema.safeParse(error.response.data)
    if (parsed.success) {
      const { code, message, fields } = parsed.data.error
      return new ApiError({
        kind: code,
        message,
        fields,
        status: error.response.status,
        cause: error,
      })
    }

    return new ApiError({
      kind: 'unknown',
      message: 'Algo deu errado. Tente novamente.',
      status: error.response.status,
      cause: error,
    })
  }

  return new ApiError({
    kind: 'unknown',
    message: 'Algo deu errado. Tente novamente.',
    cause: error,
  })
}
