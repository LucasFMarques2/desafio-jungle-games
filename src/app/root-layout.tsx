import { Outlet } from '@tanstack/react-router'
import { AuthDialog } from '@/features/auth/components/auth-dialog'
import { Toaster } from '@/shared/components/toaster'
import { TooltipProvider } from '@/shared/ui/tooltip'
import { Devtools } from './devtools'
import { MobileTabBar } from './layout/mobile-tab-bar'
import { SiteFooter } from './layout/site-footer'
import { SiteHeader } from './layout/site-header'
import { RealtimeConnection } from './realtime-connection'
import { SessionSync } from './session-sync'

export function RootLayout() {
  return (
    <TooltipProvider>
      <a
        href="#conteudo"
        className="sr-only rounded-md bg-primary px-4 py-2 font-medium text-ink focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50"
      >
        Pular para o conteúdo
      </a>

      {/* pb no mobile: espaço para a barra inferior fixa não cobrir o fim da página */}
      <div className="flex min-h-dvh flex-col pb-[calc(136px+env(safe-area-inset-bottom))] md:pb-0">
        <SiteHeader />
        {/* min-h-dvh: o rodapé começa abaixo da dobra; quando o conteúdo carrega e cresce,
            ele se move fora da tela (não conta como layout shift/CLS) */}
        <main id="conteudo" tabIndex={-1} className="min-h-dvh flex-1 focus:outline-none">
          <Outlet />
        </main>
        <SiteFooter />
      </div>

      <MobileTabBar />
      <AuthDialog />
      <Toaster />
      <RealtimeConnection />
      <SessionSync />
      <Devtools />
    </TooltipProvider>
  )
}
