import type { User } from '@/shared/api/contracts/auth'
import { collectorSchema } from '@/shared/api/contracts/checkout'

export type CollectorField = 'displayName' | 'username' | 'email' | 'referralCode' | 'note'
export type CollectorValues = Record<CollectorField, string>

export const NOTE_MAX_LENGTH = 280

/** O formulário já vem com os dados da conta (o usuário só confere). */
export function initialCollectorValues(user: User | null): CollectorValues {
  return {
    displayName: user?.displayName ?? '',
    username: user?.username ?? '',
    email: user?.email ?? '',
    referralCode: '',
    note: '',
  }
}

/** Campos opcionais vazios não vão no corpo. */
export function parseCollector(values: CollectorValues) {
  return collectorSchema.safeParse({
    ...values,
    referralCode: values.referralCode.trim() || undefined,
    note: values.note.trim() || undefined,
  })
}
