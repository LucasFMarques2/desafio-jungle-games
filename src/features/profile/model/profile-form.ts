import type { Profile } from '@/shared/api/contracts/profile'
import { ENS_SUFFIX } from '@/shared/api/contracts/profile'

export type ProfileField =
  | 'displayName'
  | 'username'
  | 'email'
  | 'ensLabel'
  | 'walletNickname'
  | 'currentPassword'
  | 'newPassword'
  | 'confirmPassword'

export type ProfileValues = Record<ProfileField, string>

export function initialProfileValues(profile: Profile): ProfileValues {
  return {
    displayName: profile.displayName,
    username: profile.username,
    email: profile.email,
    ensLabel: profile.ensName?.endsWith(ENS_SUFFIX)
      ? profile.ensName.slice(0, -ENS_SUFFIX.length)
      : (profile.ensName ?? ''),
    walletNickname: profile.walletNickname ?? '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  }
}

/** Erros da API usam os nomes do contrato; o formulário tem o campo ENS só com o nome. */
export function apiFieldToFormField(field: string): ProfileField | null {
  if (field === 'ensName') return 'ensLabel'
  const known: ProfileField[] = [
    'displayName',
    'username',
    'email',
    'walletNickname',
    'currentPassword',
    'newPassword',
  ]
  return known.includes(field as ProfileField) ? (field as ProfileField) : null
}
