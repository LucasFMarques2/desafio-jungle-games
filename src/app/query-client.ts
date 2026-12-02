import { QueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'

/**
 * Política padrão de cache (detalhada no ARCHITECTURE.md):
 * - staleTime curto: os dados de catálogo mudam (preço/estoque) e o tempo real complementa
 * - sem retry para erros 4xx (validação, sessão, permissão, não encontrado): repetir não resolve
 * - até 2 retries para falhas transitórias (rede, timeout, 5xx)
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
          if (isAxiosError(error)) {
            const status = error.response?.status
            if (status !== undefined && status >= 400 && status < 500) return false
          }
          return failureCount < 2
        },
      },
      mutations: {
        retry: false,
      },
    },
  })
}
