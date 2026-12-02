import { HttpResponse } from 'msw'
import { apiErrorStatus, type ApiErrorBody, type ApiErrorCode } from '@/shared/api/errors'

/** Resposta de erro no formato do contrato da API. */
export function apiError(code: ApiErrorCode, message: string, fields?: Record<string, string>) {
  return HttpResponse.json<ApiErrorBody>(
    { error: { code, message, fields } },
    { status: apiErrorStatus[code] },
  )
}
