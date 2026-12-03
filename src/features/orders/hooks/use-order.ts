import { useQuery } from '@tanstack/react-query'
import { useSession } from '@/features/auth/hooks/use-auth'
import { orderQueryOptions } from '../api/orders-queries'

/** Pedido do usuário logado; continua consultando enquanto estiver pendente (vale depois de refresh). */
export function useOrder(orderId: string) {
  const { user } = useSession()
  return useQuery({ ...orderQueryOptions(user?.id ?? '', orderId), enabled: user !== null })
}
