import { createFileRoute } from '@tanstack/react-router'
import { requireAuth } from '@/features/auth/lib/require-auth'
import { WalletsPage } from '@/features/wallets/pages/wallets-page'

export const Route = createFileRoute('/carteiras')({
  // Rota privada: sem sessão, abre o login e volta para cá depois de entrar
  beforeLoad: requireAuth,
  component: WalletsPage,
})
