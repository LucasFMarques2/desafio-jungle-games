import { createFileRoute } from '@tanstack/react-router'
import { requireAuth } from '@/features/auth/lib/require-auth'
import { WalletsPage } from '@/features/wallets/pages/wallets-page'

export const Route = createFileRoute('/carteiras')({
  beforeLoad: requireAuth,
  component: WalletsPage,
})
