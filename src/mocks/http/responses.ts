import { HttpResponse } from 'msw'
import { apiErrorStatus, type ApiErrorBody, type ApiErrorCode } from '@/shared/api/errors'

export function apiError(code: ApiErrorCode, message: string, fields?: Record<string, string>) {
  return HttpResponse.json<ApiErrorBody>(
    { error: { code, message, fields } },
    { status: apiErrorStatus[code] },
  )
}
