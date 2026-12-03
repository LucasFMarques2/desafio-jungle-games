import type { QueryClient } from '@tanstack/react-query'

/**
 * Raízes das chaves de cache com dados de um usuário. Ao sair, expirar ou trocar de conta,
 * tudo isso é apagado (o próximo usuário nunca vê dados do anterior).
 * Cada etapa acrescenta as suas: perfil, carteiras, pedidos, cotação do pagamento.
 */
const PRIVATE_ROOTS = new Set(['favorites', 'profile', 'wallets', 'orders', 'checkout'])

/** O carrinho muda de dono (visitante ↔ conta): é buscado de novo, não só apagado. */
const OWNER_SCOPED_ROOTS = new Set(['cart'])

export function clearPrivateCache(queryClient: QueryClient) {
  queryClient.removeQueries({
    predicate: (query) => PRIVATE_ROOTS.has(String(query.queryKey[0])),
  })
  void queryClient.invalidateQueries({
    predicate: (query) => OWNER_SCOPED_ROOTS.has(String(query.queryKey[0])),
  })
}
