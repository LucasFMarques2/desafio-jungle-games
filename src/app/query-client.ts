import { QueryClient } from '@tanstack/react-query'
import { isApiError } from '@/shared/api/errors'

const MAX_QUERY_RETRIES = 2

/**
 * Política padrão de cache (detalhada no ARCHITECTURE.md):
 * - staleTime curto: preço e estoque mudam, e o tempo real complementa
 * - retry só para falhas transitórias (rede, timeout, 5xx); erros 4xx do contrato não se resolvem repetindo
 * - mutations nunca repetem sozinhas: evita operações duplicadas
 */
export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: 5 * 60_000,
        refetchOnWindowFocus: false,
        retry: (failureCount, error) => {
          if (isApiError(error) && !error.isRetryable) return false
          return failureCount < MAX_QUERY_RETRIES
        },
      },
      mutations: {
        retry: false,
      },
    },
  })
}
