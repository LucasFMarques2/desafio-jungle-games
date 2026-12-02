import { Link, useRouterState } from '@tanstack/react-router'
import { ComingSoon } from '@/shared/components/coming-soon'
import { LoginIcon, SearchIcon } from '@/shared/icons/icons'
import { cn } from '@/shared/lib/utils'
import { CartLink } from './cart-link'
import { MobileNavDrawer } from './mobile-nav-drawer'
import { getNavSection, headerHasDivider } from './navigation'

const navItemClass = 'relative block pb-6 text-base leading-[21px] whitespace-nowrap'
const activeNavItemClass =
  'font-bold text-text-accent after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:rounded-full after:bg-text-accent'

/**
 * Header do desktop (≥1024px) e versão compacta do tablet (768–1023px), que leva o menu para um drawer.
 * No mobile (<768px) o Figma não tem header: a navegação fica na barra inferior.
 */
export function SiteHeader() {
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const section = getNavSection(pathname)
  // Integração com carrinho e sessão entra nas etapas 3 e 4
  const cartCount = 0

  return (
    <header className="hidden md:block">
      <div className="mx-auto w-full max-w-[1248px] px-6 pt-6">
        <div
          className={cn(
            'flex h-[45px] items-start justify-between',
            headerHasDivider(pathname) && 'border-b-[0.5px] border-border-soft',
          )}
        >
          <Link
            to="/"
            aria-label="Kurio, página inicial"
            className="mt-2 w-40 rounded-sm text-sm font-bold tracking-[1.4px] text-foreground"
          >
            KURIO
          </Link>

          <nav aria-label="Principal" className="hidden lg:block">
            <ul className="flex items-start gap-10">
              <li>
                <Link
                  to="/"
                  aria-current={section === 'home' ? 'page' : undefined}
                  className={cn(
                    navItemClass,
                    section === 'home' ? activeNavItemClass : 'text-foreground',
                  )}
                >
                  Início
                </Link>
              </li>
              <li>
                <Link
                  to="/"
                  hash="catalogo"
                  aria-current={section === 'market' ? 'page' : undefined}
                  className={cn(
                    navItemClass,
                    section === 'market' ? activeNavItemClass : 'text-foreground',
                  )}
                >
                  Mercado
                </Link>
              </li>
              <li>
                <ComingSoon label="Criadores" className={cn(navItemClass, 'text-foreground')}>
                  Criadores
                </ComingSoon>
              </li>
              <li>
                <ComingSoon label="Aprenda" className={cn(navItemClass, 'text-foreground')}>
                  Aprenda
                </ComingSoon>
              </li>
            </ul>
          </nav>

          <div className="flex items-center gap-7">
            <Link
              to="/"
              hash="busca"
              aria-label="Buscar NFTs"
              className="rounded-sm p-0.5 text-foreground"
            >
              <SearchIcon />
            </Link>
            <CartLink count={cartCount} />
            <Link
              to="/entrar"
              className="inline-flex h-[35px] w-[100px] items-center justify-center gap-1 rounded-[6px] bg-primary text-base font-medium text-ink transition-colors hover:bg-primary/85"
            >
              <LoginIcon />
              Entrar
            </Link>
            <MobileNavDrawer section={section} />
          </div>
        </div>
      </div>
    </header>
  )
}
