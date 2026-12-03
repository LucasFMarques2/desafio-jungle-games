import { delay, http, HttpResponse } from 'msw'
import { apiError } from './responses'
import { getMockConfig, subscribeMockConfig, type LatencyMode, type MockConfig } from '../config'
import { createRandom } from '../utils/random'

let requestIndex = 0
let random = createRandom(getMockConfig().seed)

subscribeMockConfig(() => {
  requestIndex = 0
  random = createRandom(getMockConfig().seed)
})

function latencyFor(mode: LatencyMode, index: number): number {
  switch (mode) {
    case 'none':
      return 0
    case 'fast':
      return 150
    case 'slow':
      return 2_500
    case 'variable':
      return Math.round(100 + random() * 1_400)
    case 'out-of-order':
      return index % 2 === 0 ? 1_500 : 200
  }
}

function shouldFail(config: MockConfig, pathname: string) {
  return config.failure !== 'none' && pathname.startsWith(config.failurePath)
}

export const networkHandler = http.all('/api/*', async ({ request }) => {
  const config = getMockConfig()
  const index = requestIndex++
  const { pathname } = new URL(request.url)

  const ms = latencyFor(config.latency, index)
  if (ms > 0) await delay(ms)

  if (!shouldFail(config, pathname)) return undefined

  switch (config.failure) {
    case 'offline':
      return HttpResponse.error()
    case 'timeout':
      await delay('infinite')
      return undefined
    case 'server-error':
      return HttpResponse.json(
        { error: { code: 'transient_failure', message: 'Erro interno no servidor.' } },
        { status: 500 },
      )
    case 'service-unavailable':
      return apiError('transient_failure', 'Serviço temporariamente indisponível. Tente novamente.')
    case 'none':
      return undefined
  }
})
