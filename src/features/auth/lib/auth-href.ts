import { AUTH_SEARCH_KEYS } from '../model/auth-search'

interface LocationLike {
  pathname: string
  searchStr: string
  hash: string
}

/**
 * Monta o endereço atual trocando só os parâmetros do diálogo de conta.
 * Trabalha sobre a string da URL para preservar todos os outros parâmetros da página
 * (filtros do catálogo, edição do detalhe...) sem depender do tipo de cada rota.
 */
export function withAuthParams(
  location: LocationLike,
  params: Partial<Record<(typeof AUTH_SEARCH_KEYS)[number], string | undefined>>,
) {
  const search = new URLSearchParams(location.searchStr)
  for (const key of AUTH_SEARCH_KEYS) search.delete(key)
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) search.set(key, value)
  }
  const query = search.toString()
  return `${location.pathname}${query ? `?${query}` : ''}${location.hash ? `#${location.hash}` : ''}`
}

/** Só caminhos internos ("/pagamento"); nada de "//site.com" ou URLs absolutas (open redirect). */
export function safeRedirect(path: string | undefined) {
  if (!path || !path.startsWith('/') || path.startsWith('//') || path.startsWith('/\\')) {
    return undefined
  }
  return path
}
