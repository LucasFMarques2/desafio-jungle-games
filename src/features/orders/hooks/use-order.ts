import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { useSession } from '@/features/auth/hooks/use-auth'
import { cartKeys } from '@/features/cart/api/cart-queries'
import { catalogKeys } from '@/features/catalog/api/catalog-queries'
import { nftDetailKeys } from '@/features/nft-detail/api/nft-detail-queries'
import { orderQueryOptions } from '../api/orders-queries'

export function useOrder(orderId: string) {
  const { user } = useSession()
  const queryClient = useQueryClient()
  const query = useQuery({ ...orderQueryOptions(user?.id ?? '', orderId), enabled: user !== null })
  const status = query.data?.status

  useEffect(() => {
    if (!status || status === 'pending') return
    void queryClient.invalidateQueries({ queryKey: cartKeys.all })
    void queryClient.invalidateQueries({ queryKey: catalogKeys.all })
    void queryClient.invalidateQueries({ queryKey: nftDetailKeys.all })
  }, [status, queryClient])

  return query
}
