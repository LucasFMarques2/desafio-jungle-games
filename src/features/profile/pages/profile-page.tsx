import { QueryErrorState } from '@/shared/components/query-error-state'
import { Skeleton } from '@/shared/ui/skeleton'
import { AccountLayout } from '../components/account-layout'
import { ProfileForm } from '../components/profile-form'
import { useProfile } from '../hooks/use-profile'

export function ProfilePage() {
  const profile = useProfile()

  return (
    <AccountLayout>
      {profile.isPending ? (
        <div aria-busy="true" className="grid gap-5 md:grid-cols-2">
          <p role="status" className="sr-only">
            Carregando perfil…
          </p>
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="h-[66px] w-full" />
          ))}
        </div>
      ) : !profile.data ? (
        <QueryErrorState
          title="Não foi possível carregar seu perfil"
          error={profile.error}
          onRetry={() => void profile.refetch()}
          isRetrying={profile.isFetching}
        />
      ) : (
        // Remonta o formulário se a conta mudar (troca de usuário em outra aba)
        <ProfileForm key={profile.data.id} profile={profile.data} />
      )}
    </AccountLayout>
  )
}
