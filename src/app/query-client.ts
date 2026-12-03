import { QueryClient } from '@tanstack/react-query'
import { isApiError } from '@/shared/api/errors'

const MAX_QUERY_RETRIES = 2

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
