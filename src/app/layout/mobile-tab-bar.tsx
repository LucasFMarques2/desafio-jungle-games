import { Link, useRouterState } from '@tanstack/react-router'
import type { ComponentType, SVGProps } from 'react'
import { QrScannerButton } from '@/features/qr-scanner/components/qr-scanner-button'
import { ComingSoon } from '@/shared/components/coming-soon'
import { HeartIcon, HomeIcon, ShopIcon, UserIcon } from '@/shared/icons/icons'
import { cn } from '@/shared/lib/utils'
import { isAccountPath } from './navigation'

const itemClass = 'grid size-11 place-items-center rounded-full'

function TabLink({
  to,
  label,
  active,
  Icon,
}: {
  to: '/' | '/carrinho' | '/perfil'
  label: string
  active: boolean
  Icon: ComponentType<SVGProps<SVGSVGElement>>
}) {
  return (
    <Link
      to={to}
      aria-label={label}
      aria-current={active ? 'page' : undefined}
      className={cn(itemClass, active ? 'text-text-accent' : 'text-text-secondary')}
    >
      <Icon />
    </Link>
  )
}

/**
 * Barra inferior do mobile (<768px), com o recorte curvo do Figma em volta do botão central.
 * As laterais esticam conforme a largura; o recorte tem largura fixa para não deformar.
 */
export function MobileTabBar() {
  const pathname = useRouterState({ select: (state) => state.location.pathname })

  // No detalhe do NFT o Figma troca a barra pela barra de compra (fixa no rodapé da tela);
  // no pagamento a tela é um fluxo focado (voltar no topo), sem a barra cobrindo "Confirmar compra"
  if (pathname.startsWith('/nft/') || pathname === '/pagamento') return null

  return (
    <nav
      aria-label="Navegação principal"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 md:hidden"
    >
      <div className="relative h-[calc(126px+env(safe-area-inset-bottom))]">
        <div className="pointer-events-auto absolute inset-x-0 bottom-0 flex h-[calc(95px+env(safe-area-inset-bottom))] drop-shadow-[0_-10px_15px_rgba(10,6,4,0.45)]">
          <ul className="grid flex-1 grid-cols-2 place-items-center rounded-tl-[29px] bg-surface-card pb-[env(safe-area-inset-bottom)]">
            <li>
              <TabLink to="/" label="Início" active={pathname === '/'} Icon={HomeIcon} />
            </li>
            <li>
              <ComingSoon label="Favoritos" className={cn(itemClass, 'text-text-secondary')}>
                <HeartIcon />
              </ComingSoon>
            </li>
          </ul>
          <svg
            aria-hidden="true"
            viewBox="0 0 151.7 95"
            preserveAspectRatio="none"
            className="h-full w-[151.7px] shrink-0 fill-surface-card"
          >
            <path d="M0 0C13.75 0 25.98 8.2 31.83 20.65C39.59 37.18 56.39 48.62 75.85 48.62C95.31 48.62 112.11 37.17 119.87 20.65C125.72 8.2 137.94 0 151.7 0V95H0Z" />
          </svg>
          <ul className="grid flex-1 grid-cols-2 place-items-center rounded-tr-[29px] bg-surface-card pb-[env(safe-area-inset-bottom)]">
            <li>
              <TabLink
                to="/carrinho"
                label="Carrinho"
                active={pathname === '/carrinho'}
                Icon={ShopIcon}
              />
            </li>
            <li>
              <TabLink
                to="/perfil"
                label="Minha conta"
                active={isAccountPath(pathname)}
                Icon={UserIcon}
              />
            </li>
          </ul>
        </div>

        {/* Leitor de QR code: abre a câmera e leva ao detalhe do NFT lido */}
        <QrScannerButton className="pointer-events-auto absolute top-0 left-1/2 grid size-[65px] -translate-x-1/2 place-items-center rounded-full bg-[linear-gradient(180deg,rgb(210_138_76/0.4)_-17%,rgb(210_138_76)_109%)] text-foreground" />
      </div>
    </nav>
  )
}
