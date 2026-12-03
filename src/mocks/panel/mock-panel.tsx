import { useId, useSyncExternalStore, type ChangeEvent } from 'react'
import { useSocketStatus } from '@/shared/lib/realtime/use-socket-status'
import { Button } from '@/shared/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/shared/ui/sheet'
import {
  failureModes,
  getMockConfig,
  latencyModes,
  mockScenarios,
  resetMockConfig,
  setMockConfig,
  subscribeMockConfig,
  type FailureMode,
  type LatencyMode,
  type MockScenario,
} from '../config'
import { expireAllSessions } from '../auth/sessions'
import { resetDb } from '../db/store'
import { realtimeServer } from '../realtime/server'

const latencyLabels: Record<LatencyMode, string> = {
  none: 'Sem atraso',
  fast: 'Rápida (150 ms)',
  slow: 'Lenta (2,5 s)',
  variable: 'Variável (100 ms a 1,5 s)',
  'out-of-order': 'Fora de ordem',
}

const failureLabels: Record<FailureMode, string> = {
  none: 'Nenhuma',
  offline: 'Sem conexão',
  timeout: 'Timeout (sem resposta)',
  'server-error': 'Erro 500',
  'service-unavailable': 'Indisponível (503)',
}

const scenarioLabels: Record<MockScenario, string> = {
  default: 'Padrão (dados completos)',
  'catalog-empty': 'Catálogo vazio',
  'payment-refused': 'Pagamento recusado',
  'wallet-rejected': 'Conexão da carteira recusada',
  'order-timeout': 'Pedido criado, resposta perdida',
}

const selectClass =
  'h-10 w-full rounded-md border border-input bg-surface-dark px-3 text-sm text-foreground'

/** Painel da demonstração: escolhe condições de rede, derruba o tempo real e restaura os dados. */
export function MockPanel() {
  const config = useSyncExternalStore(subscribeMockConfig, getMockConfig)
  const socketStatus = useSocketStatus()
  const latencyId = useId()
  const failureId = useId()
  const pathId = useId()
  const scenarioId = useId()

  if (!config.showPanel) return null

  function handleResetData() {
    resetDb()
    window.location.reload()
  }

  return (
    <Sheet>
      <SheetTrigger
        render={
          <Button
            variant="secondary"
            size="sm"
            className="fixed top-1/2 left-0 z-50 -translate-y-1/2 rounded-l-none border border-l-0 border-border-soft [writing-mode:vertical-rl]"
          />
        }
      >
        Mocks
      </SheetTrigger>
      <SheetContent side="left" className="w-80 overflow-y-auto bg-surface-card">
        <SheetHeader>
          <SheetTitle>Painel de mocks</SheetTitle>
          <SheetDescription>
            Simula condições de rede e falhas da API. A configuração fica salva neste navegador.
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-col gap-5 px-4 pb-6">
          <div className="flex flex-col gap-2">
            <label htmlFor={scenarioId} className="text-sm font-medium">
              Cenário
            </label>
            <select
              id={scenarioId}
              value={config.scenario}
              onChange={(event: ChangeEvent<HTMLSelectElement>) =>
                setMockConfig({ scenario: event.target.value as MockScenario })
              }
              className={selectClass}
            >
              {mockScenarios.map((scenario) => (
                <option key={scenario} value={scenario}>
                  {scenarioLabels[scenario]}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor={latencyId} className="text-sm font-medium">
              Latência
            </label>
            <select
              id={latencyId}
              value={config.latency}
              onChange={(event: ChangeEvent<HTMLSelectElement>) =>
                setMockConfig({ latency: event.target.value as LatencyMode })
              }
              className={selectClass}
            >
              {latencyModes.map((mode) => (
                <option key={mode} value={mode}>
                  {latencyLabels[mode]}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor={failureId} className="text-sm font-medium">
              Falha simulada
            </label>
            <select
              id={failureId}
              value={config.failure}
              onChange={(event: ChangeEvent<HTMLSelectElement>) =>
                setMockConfig({ failure: event.target.value as FailureMode })
              }
              className={selectClass}
            >
              {failureModes.map((mode) => (
                <option key={mode} value={mode}>
                  {failureLabels[mode]}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor={pathId} className="text-sm font-medium">
              Rotas afetadas pela falha
            </label>
            <input
              id={pathId}
              value={config.failurePath}
              onChange={(event) => setMockConfig({ failurePath: event.target.value })}
              className={selectClass}
            />
            <p className="text-xs text-muted-foreground">Ex.: /api (todas) ou /api/nfts</p>
          </div>

          <div className="flex flex-col gap-2 border-t border-border pt-4">
            <p className="text-sm">
              Tempo real:{' '}
              <span
                className={socketStatus === 'connected' ? 'text-text-accent' : 'text-destructive'}
              >
                {socketStatus === 'connected' ? 'conectado' : 'desconectado'}
              </span>
            </p>
            <Button variant="outline" onClick={() => realtimeServer.disconnectAll()}>
              Derrubar conexão
            </Button>
          </div>

          <div className="flex flex-col gap-2 border-t border-border pt-4">
            <p className="text-sm">Sessão</p>
            <Button variant="outline" onClick={expireAllSessions}>
              Expirar sessão agora
            </Button>
            <p className="text-xs text-muted-foreground">
              A próxima ação que precisa de login trata a sessão como expirada.
            </p>
          </div>

          <div className="flex flex-col gap-2 border-t border-border pt-4">
            <Button variant="outline" onClick={resetMockConfig}>
              Restaurar configuração padrão
            </Button>
            <Button variant="destructive" onClick={handleResetData}>
              Resetar dados simulados
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
