/**
 * Seções do menu principal. O Figma marca "Mercado" como ativo no fluxo de compra
 * (detalhe, carrinho, pagamento e confirmação) e "Início" nas demais telas.
 */
export type NavSection = 'home' | 'market'

const MARKET_PATHS = ['/nft', '/carrinho', '/pagamento', '/pedido']

function matchesPath(pathname: string, base: string) {
  return pathname === base || pathname.startsWith(`${base}/`)
}

export function getNavSection(pathname: string): NavSection {
  return MARKET_PATHS.some((base) => matchesPath(pathname, base)) ? 'market' : 'home'
}

/** No Figma, as telas do fluxo de compra usam o header sem a linha divisória. */
export function headerHasDivider(pathname: string) {
  return getNavSection(pathname) === 'home'
}

export const ACCOUNT_PATHS = ['/perfil', '/carteiras', '/entrar', '/cadastro']

export function isAccountPath(pathname: string) {
  return ACCOUNT_PATHS.some((base) => matchesPath(pathname, base))
}
