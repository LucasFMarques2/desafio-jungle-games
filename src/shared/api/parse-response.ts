import type { z } from 'zod'
import { ApiError } from './errors'

export function parseResponse<TSchema extends z.ZodType>(
  schema: TSchema,
  data: unknown,
): z.output<TSchema> {
  const result = schema.safeParse(data)
  if (!result.success) {
    throw new ApiError({
      kind: 'unknown',
      message: 'Resposta inesperada do servidor.',
      cause: result.error,
    })
  }
  return result.data
}
