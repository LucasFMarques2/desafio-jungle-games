import { useState } from 'react'
import { useConnectWallet, useDisconnectWallet } from '@/features/wallets/hooks/use-wallets'
import type { WalletSession } from '@/shared/api/contracts/wallets'

/**
 * Conexão simulada com a carteira escolhida no pagamento.
 * Fica só na memória da tela: ao sair ou recarregar, é preciso conectar de novo.
 */
export function useWalletConnection() {
  const [session, setSession] = useState<WalletSession | null>(null)
  const connectMutation = useConnectWallet()
  const disconnectMutation = useDisconnectWallet()

  async function connect(walletId: string) {
    const created = await connectMutation.mutateAsync(walletId)
    setSession(created)
    return created
  }

  function disconnect() {
    if (!session) return
    const id = session.id
    setSession(null)
    disconnectMutation.mutate(id)
  }

  return {
    session,
    isConnecting: connectMutation.isPending,
    connect,
    disconnect,
    /** O servidor já não reconhece a conexão: só esquece localmente */
    forget: () => setSession(null),
  }
}
