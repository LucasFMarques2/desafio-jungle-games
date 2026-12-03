import { LoginIcon } from '@/shared/icons/icons'
import { useAuthDialog } from '../hooks/use-auth-dialog'
import { useSession } from '../hooks/use-auth'
import { UserMenu } from './user-menu'

export function HeaderAuthAction() {
  const { user, isPending } = useSession()
  const { hrefFor, open } = useAuthDialog()

  if (isPending) return <div aria-hidden="true" className="h-[35px] w-[100px]" />
  if (user) return <UserMenu user={user} />

  return (
    <a
      href={hrefFor('entrar')}
      onClick={(event) => {
        event.preventDefault()
        void open('entrar')
      }}
      className="inline-flex h-[35px] w-[100px] items-center justify-center gap-1.5 rounded-[6px] bg-primary text-base font-medium text-ink transition-colors hover:bg-primary/85"
    >
      <LoginIcon />
      Entrar
    </a>
  )
}
