import { Link, useNavigate, useRouterState } from '@tanstack/react-router'
import {
  AlertTriangleIcon,
  BadgePercentIcon,
  DownloadIcon,
  HeartIcon,
  LogOutIcon,
  ShoppingCartIcon,
  UserIcon,
  WalletIcon,
  type LucideIcon,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { useLogout } from '@/features/auth/hooks/use-auth'
import { ComingSoon } from '@/shared/components/coming-soon'
import { cn } from '@/shared/lib/utils'

const LINKS: Array<{ to: '/perfil' | '/carteiras'; label: string; Icon: LucideIcon }> = [
  { to: '/perfil', label: 'Dados do perfil', Icon: UserIcon },
  { to: '/carteiras', label: 'Carteiras', Icon: WalletIcon },
]

/** Itens do Figma fora do escopo desta versão: aparecem esmaecidos, com "em breve". */
const SOON: Array<{ label: string; Icon: LucideIcon }> = [
  { label: 'Atividade', Icon: ShoppingCartIcon },
  { label: 'Lista de interesse', Icon: HeartIcon },
  { label: 'Ofertas', Icon: BadgePercentIcon },
  { label: 'Arquivos baixados', Icon: DownloadIcon },
  { label: 'Suporte', Icon: AlertTriangleIcon },
]

/** Item do menu lateral: borda esquerda sempre reservada (o texto não "pula" ao ativar). */
const sideItem =
  'flex w-full items-center gap-3 border-l-2 px-4 py-2.5 text-left text-sm transition-colors'

/**
 * Área da conta (Perfil e Carteiras).
 * Desktop: menu lateral "Meu perfil" do Figma, fixo ao rolar.
 * Mobile (sem frame no Figma): abas roláveis no topo e "Sair" no fim da página.
 */
export function AccountLayout({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const navigate = useNavigate()
  const logout = useLogout()

  function signOut() {
    logout.mutate(undefined, { onSettled: () => void navigate({ to: '/' }) })
  }

  return (
    <div className="mx-auto grid w-full max-w-[1248px] gap-6 px-6 pt-6 pb-16 md:grid-cols-[220px_minmax(0,1fr)] md:gap-8 md:pt-8 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-12">
      {/* Mobile: abas */}
      <nav aria-label="Meu perfil" className="-mx-6 md:hidden">
        <ul className="flex gap-2 overflow-x-auto px-6 pb-1 [scrollbar-width:none]">
          {LINKS.map(({ to, label, Icon }) => {
            const active = pathname === to
            return (
              <li key={to} className="shrink-0">
                <Link
                  to={to}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex h-10 items-center gap-2 rounded-full border px-4 text-sm transition-colors',
                    active
                      ? 'border-primary bg-primary/10 text-text-accent'
                      : 'border-border-soft text-foreground hover:border-primary',
                  )}
                >
                  <Icon aria-hidden="true" className="size-4" />
                  {label}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      {/* Desktop: menu lateral */}
      <nav
        aria-label="Meu perfil"
        className="hidden self-start overflow-hidden rounded-[6px] bg-surface-card md:sticky md:top-6 md:block"
      >
        <p className="px-4 pt-4 pb-3 text-base font-bold text-foreground">Meu perfil</p>
        <ul className="flex flex-col pb-2">
          {LINKS.map(({ to, label, Icon }) => {
            const active = pathname === to
            return (
              <li key={to}>
                <Link
                  to={to}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    sideItem,
                    active
                      ? 'border-primary bg-primary/10 font-medium text-text-accent'
                      : 'border-transparent text-foreground hover:bg-surface-dark hover:text-text-accent',
                  )}
                >
                  <Icon aria-hidden="true" className="size-4 shrink-0" />
                  <span className="truncate">{label}</span>
                </Link>
              </li>
            )
          })}
          {SOON.map(({ label, Icon }) => (
            <li key={label}>
              <ComingSoon
                label={label}
                className={cn(sideItem, 'rounded-none border-transparent text-text-secondary/70')}
              >
                <Icon aria-hidden="true" className="size-4 shrink-0" />
                <span className="truncate">{label}</span>
              </ComingSoon>
            </li>
          ))}
        </ul>
        <div className="border-t border-border-soft py-2">
          <button
            type="button"
            onClick={signOut}
            disabled={logout.isPending}
            className={cn(
              sideItem,
              'border-transparent font-bold text-text-accent hover:bg-surface-dark disabled:opacity-60',
            )}
          >
            <LogOutIcon aria-hidden="true" className="size-4 shrink-0" />
            Sair
          </button>
        </div>
      </nav>

      <div className="min-w-0">{children}</div>

      <div className="border-t border-border-soft pt-4 md:hidden">
        <button
          type="button"
          onClick={signOut}
          disabled={logout.isPending}
          className="flex h-11 items-center gap-2 rounded-sm text-sm font-bold text-text-accent disabled:opacity-60"
        >
          <LogOutIcon aria-hidden="true" className="size-4" />
          Sair
        </button>
      </div>
    </div>
  )
}
