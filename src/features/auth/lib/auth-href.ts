import { AUTH_SEARCH_KEYS } from '../model/auth-search'

interface LocationLike {
  pathname: string
  searchStr: string
  hash: string
}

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

export function safeRedirect(path: string | undefined) {
  if (!path || !path.startsWith('/') || path.startsWith('//') || path.startsWith('/\\')) {
    return undefined
  }
  return path
}
