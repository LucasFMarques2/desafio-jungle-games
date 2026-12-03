import { createFileRoute } from '@tanstack/react-router'
import { requireAuth } from '@/features/auth/lib/require-auth'
import { ProfilePage } from '@/features/profile/pages/profile-page'

export const Route = createFileRoute('/perfil')({
  // Rota privada: sem sessão, abre o login e volta para cá depois de entrar
  beforeLoad: requireAuth,
  component: ProfilePage,
})
