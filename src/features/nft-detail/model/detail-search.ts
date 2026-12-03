import { z } from 'zod'

/**
 * Estado do detalhe na URL: a edição escolhida (/nft/emerald-ape-042?edicao=emerald-ape-042-e2).
 * Link compartilhado e refresh abrem na mesma edição. Valor inválido cai na primeira disponível.
 */
export const detailSearchSchema = z.object({
  edicao: z.string().max(120).optional().catch(undefined),
})

export type DetailSearch = z.infer<typeof detailSearchSchema>
