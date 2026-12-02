import { isApiError } from './errors'

/** Mensagem para o usuário a partir do erro normalizado da API. */
export function describeQueryError(error: unknown): string {
  if (isApiError(error)) {
    if (error.kind === 'network_error') {
      return 'Sem conexão com o servidor. Verifique sua internet e tente de novo.'
    }
    if (error.kind === 'timeout') return 'O servidor demorou para responder. Tente de novo.'
    if (error.kind === 'transient_failure' || (error.status ?? 0) >= 500) {
      return 'O serviço está instável no momento. Tente de novo em instantes.'
    }
  }
  return 'Não foi possível carregar os dados.'
}
