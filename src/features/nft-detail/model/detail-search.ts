import { z } from 'zod'

export const detailSearchSchema = z.object({
  edicao: z.string().max(120).optional().catch(undefined),
})

export type DetailSearch = z.infer<typeof detailSearchSchema>
