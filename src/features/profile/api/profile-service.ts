import {
  profileSchema,
  type ChangePasswordBody,
  type Profile,
  type UpdateProfileBody,
} from '@/shared/api/contracts/profile'
import { parseResponse } from '@/shared/api/parse-response'
import { apiClient } from '@/shared/lib/http/api-client'

export async function fetchProfile(signal?: AbortSignal): Promise<Profile> {
  const { data } = await apiClient.get('/profile', { signal })
  return parseResponse(profileSchema, data)
}

export async function updateProfile(body: UpdateProfileBody): Promise<Profile> {
  const { data } = await apiClient.patch('/profile', body)
  return parseResponse(profileSchema, data)
}

export async function updateAvatar(dataUrl: string): Promise<Profile> {
  const { data } = await apiClient.put('/profile/avatar', { dataUrl })
  return parseResponse(profileSchema, data)
}

export async function removeAvatar(): Promise<Profile> {
  const { data } = await apiClient.delete('/profile/avatar')
  return parseResponse(profileSchema, data)
}

export async function changePassword(body: ChangePasswordBody): Promise<void> {
  await apiClient.post('/profile/password', body)
}
