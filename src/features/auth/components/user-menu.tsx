import { Menu } from '@base-ui/react/menu'
import { useNavigate } from '@tanstack/react-router'
import { ChevronDownIcon, LogOutIcon, UserIcon, WalletIcon } from 'lucide-react'
import type { User } from '@/shared/api/contracts/auth'
import { useLogout } from '../hooks/use-auth'

const itemClass =
  'flex cursor-pointer items-center gap-2.5 rounded-[6px] px-3 py-2 text-sm text-foreground outline-none select-none data-highlighted:bg-surface-dark data-highlighted:text-text-accent'

/** Menu da conta no header (substitui o botão Entrar depois do login). */
export function UserMenu({ user }: { user: User }) {
  const navigate = useNavigate()
  const logout = useLogout()
  const initial = user.displayName.trim().charAt(0).toUpperCase() || '?'

  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={`Conta de ${user.displayName}`}
        className="flex h-[35px] max-w-[180px] items-center gap-2 rounded-[6px] border border-border-soft pr-2 pl-1 text-sm text-foreground transition-colors hover:border-primary data-popup-open:border-primary"
      >
        {user.avatarUrl ? (
          <img
            src={user.avatarUrl}
            alt=""
            className="size-[27px] shrink-0 rounded-[4px] object-cover"
          />
        ) : (
          <span
            aria-hidden="true"
            className="grid size-[27px] shrink-0 place-items-center rounded-[4px] bg-primary text-sm font-bold text-ink"
          >
            {initial}
          </span>
        )}
        <span className="truncate">{user.displayName}</span>
        <ChevronDownIcon aria-hidden="true" className="size-4 shrink-0" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner sideOffset={8} align="end" className="z-50">
          <Menu.Popup className="min-w-56 rounded-lg border border-border bg-surface-card p-1 shadow-xl transition data-ending-style:opacity-0 data-starting-style:opacity-0">
            <div className="px-3 py-2">
              <p className="truncate text-sm font-bold text-foreground">{user.displayName}</p>
              <p className="truncate text-xs text-text-secondary">{user.email}</p>
            </div>
            <Menu.Separator className="my-1 h-px bg-border" />
            <Menu.Item className={itemClass} onClick={() => void navigate({ to: '/perfil' })}>
              <UserIcon aria-hidden="true" className="size-4" />
              Meu perfil
            </Menu.Item>
            <Menu.Item className={itemClass} onClick={() => void navigate({ to: '/carteiras' })}>
              <WalletIcon aria-hidden="true" className="size-4" />
              Carteiras
            </Menu.Item>
            <Menu.Separator className="my-1 h-px bg-border" />
            <Menu.Item
              className={itemClass}
              onClick={() =>
                logout.mutate(undefined, { onSettled: () => void navigate({ to: '/' }) })
              }
            >
              <LogOutIcon aria-hidden="true" className="size-4" />
              Sair
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}
