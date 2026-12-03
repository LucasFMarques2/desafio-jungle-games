import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { sessionKeys } from '@/features/auth/api/auth-queries'
import { useSession } from '@/features/auth/hooks/use-auth'
import type { Session } from '@/shared/api/contracts/auth'
import type { Profile } from '@/shared/api/contracts/profile'
import { profileKeys, profileQueryOptions } from '../api/profile-queries'
import { changePassword, removeAvatar, updateAvatar, updateProfile } from '../api/profile-service'

export function useProfile() {
  const { user } = useSession()
  return useQuery({ ...profileQueryOptions(user?.id ?? ''), enabled: user !== null })
}

/**
 * Toda alteração devolve o perfil atualizado: ele vai para o cache do perfil e para o usuário da
 * sessão (nome e avatar do header mudam na hora, sem nova requisição).
 */
function useProfileMutation<TVariables>(mutationFn: (variables: TVariables) => Promise<Profile>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: (profile) => {
      queryClient.setQueryData(profileKeys.forUser(profile.id), profile)
      queryClient.setQueryData<Session | null>(sessionKeys.all, (session) =>
        session
          ? {
              ...session,
              user: {
                id: profile.id,
                username: profile.username,
                email: profile.email,
                displayName: profile.displayName,
                avatarUrl: profile.avatarUrl,
                createdAt: profile.createdAt,
              },
            }
          : session,
      )
    },
  })
}

export function useUpdateProfile() {
  return useProfileMutation(updateProfile)
}

export function useUpdateAvatar() {
  return useProfileMutation(updateAvatar)
}

export function useRemoveAvatar() {
  return useProfileMutation(() => removeAvatar())
}

export function useChangePassword() {
  return useMutation({ mutationFn: changePassword })
}
