import { Dialog } from '@base-ui/react/dialog'
import { useRouter, useSearch } from '@tanstack/react-router'
import { XIcon } from 'lucide-react'
import { cn } from '@/shared/lib/utils'
import { useAuthDialog } from '../hooks/use-auth-dialog'
import { useSession } from '../hooks/use-auth'
import { safeRedirect } from '../lib/auth-href'
import { SESSION_EXPIRED_MESSAGE, type AuthDialogMode } from '../model/auth-search'
import { LoginForm } from './login-form'
import { RegisterForm } from './register-form'
import { SocialLogin } from './social-login'

const copy: Record<AuthDialogMode, { title: string; mobileTitle: string; subtitle: string }> = {
  entrar: {
    title: 'Entrar',
    mobileTitle: 'Entrar',
    subtitle: 'Entre para gerenciar sua carteira, coleção e perfil de criador.',
  },
  cadastro: {
    title: 'Criar conta',
    mobileTitle: 'Criar perfil de colecionador',
    subtitle: 'Crie seu perfil de colecionador e conecte uma carteira quando quiser.',
  },
}

/**
 * Login e cadastro. Desktop/tablet: diálogo centralizado com o fundo desfocado.
 * Mobile: tela cheia com o logo, como no Figma. Aberto por ?conta= em qualquer página.
 */
export function AuthDialog() {
  const search = useSearch({ strict: false })
  const router = useRouter()
  const { hrefFor, open: openMode, close } = useAuthDialog()
  const { isAuthenticated } = useSession()

  const mode = search.conta
  // Já logado (ex.: refresh com ?conta= na URL): não há o que mostrar
  const isOpen = mode !== undefined && !isAuthenticated

  function handleSuccess() {
    const target = safeRedirect(search.voltar)
    if (target) void router.navigate({ href: target, replace: true })
    else void close()
  }

  function switchTo(next: AuthDialogMode) {
    void openMode(next, { voltar: search.voltar, replace: true })
  }

  const current = mode ? copy[mode] : copy.entrar

  return (
    <Dialog.Root
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) void close()
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-ink/60 backdrop-blur-md transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-ink transition duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0 md:inset-auto md:top-1/2 md:left-1/2 md:max-h-[calc(100dvh-2rem)] md:w-[500px] md:-translate-x-1/2 md:-translate-y-1/2 md:overflow-hidden md:rounded-[8px] md:border md:border-border md:bg-surface-card md:shadow-2xl md:data-ending-style:scale-95 md:data-starting-style:scale-95">
          <Dialog.Close
            aria-label="Fechar"
            className="absolute top-3 right-3 z-10 grid size-9 place-items-center rounded-full text-text-secondary transition-colors hover:text-text-accent"
          >
            <XIcon aria-hidden="true" className="size-5" />
          </Dialog.Close>

          <div className="flex flex-1 flex-col px-7 pt-20 pb-[calc(2.5rem+env(safe-area-inset-bottom))] md:flex-none md:overflow-y-auto md:px-20 md:pt-12 md:pb-10">
            {/* Topo do mobile: logo grande e título */}
            <div className="mb-10 flex flex-col items-center gap-10 md:hidden">
              <p aria-hidden="true" className="text-4xl font-bold tracking-[3.6px] text-foreground">
                KURIO
              </p>
            </div>

            {/* Abas do desktop (comentário #36: centralizadas; #35: subtítulo perto do título) */}
            <nav aria-label="Conta" className="mb-3 hidden justify-center md:flex">
              <ul className="flex items-center gap-2 text-xl leading-5">
                {(['entrar', 'cadastro'] as const).map((item, index) => (
                  <li key={item} className="flex items-center gap-2">
                    {index > 0 && <span aria-hidden="true" className="h-5 w-px bg-foreground" />}
                    <a
                      href={hrefFor(item, { voltar: search.voltar })}
                      onClick={(event) => {
                        event.preventDefault()
                        switchTo(item)
                      }}
                      aria-current={mode === item ? 'page' : undefined}
                      className={cn(
                        'rounded-sm transition-colors',
                        mode === item
                          ? 'text-text-accent'
                          : 'text-foreground hover:text-text-accent',
                      )}
                    >
                      {copy[item].title}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            <Dialog.Title className="mb-8 text-center text-base font-bold text-foreground md:sr-only">
              {current.mobileTitle}
            </Dialog.Title>
            <Dialog.Description className="mb-6 hidden text-center text-xs leading-4 text-foreground md:block">
              {current.subtitle}
            </Dialog.Description>

            {/* Só a sessão expirada ganha aviso (explica por que o login apareceu no meio do uso) */}
            {search.motivo === 'sessao-expirada' && (
              <p
                role="status"
                className="mb-5 rounded-[6px] border border-primary/50 bg-primary/10 px-3 py-2 text-center text-sm text-text-accent"
              >
                {SESSION_EXPIRED_MESSAGE}
              </p>
            )}

            {/* Campos, botão e social com a mesma largura e alinhamento (comentário #48) */}
            <div className="flex flex-col gap-8">
              {mode === 'cadastro' ? (
                <RegisterForm onSuccess={handleSuccess} />
              ) : (
                <LoginForm onSuccess={handleSuccess} />
              )}
              <SocialLogin />
            </div>

            <p className="mt-10 text-center text-sm text-text-secondary md:hidden">
              {mode === 'cadastro' ? 'Já tem uma conta? ' : 'Novo na Kurio? '}
              <a
                href={hrefFor(mode === 'cadastro' ? 'entrar' : 'cadastro', {
                  voltar: search.voltar,
                })}
                onClick={(event) => {
                  event.preventDefault()
                  switchTo(mode === 'cadastro' ? 'entrar' : 'cadastro')
                }}
                className="font-medium text-text-accent underline-offset-4 hover:underline"
              >
                {mode === 'cadastro' ? 'Entre' : 'Crie uma conta'}
              </a>
            </p>
          </div>

          {/* Faixa laranja do rodapé do modal (Figma) */}
          <div aria-hidden="true" className="hidden h-2.5 shrink-0 bg-primary md:block" />
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
