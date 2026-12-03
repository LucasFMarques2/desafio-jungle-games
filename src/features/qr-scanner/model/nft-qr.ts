/**
 * O QR de um NFT é a URL pública do detalhe (https://.../nft/<id>).
 * Assim ele funciona no leitor do app e também na câmera nativa do celular.
 */
const NFT_PATH = /^\/nft\/([a-z0-9-]{1,80})\/?$/

export function buildNftQrValue(nftId: string, origin = window.location.origin) {
  return `${origin}/nft/${encodeURIComponent(nftId)}`
}

/**
 * Extrai o id do NFT de um texto lido. Só aceita o formato /nft/<id>:
 * qualquer outro QR (site, Pix, Wi-Fi...) é recusado e nunca vira navegação.
 */
export function parseNftQr(text: string): string | null {
  let url: URL
  try {
    url = new URL(text.trim(), window.location.origin)
  } catch {
    return null
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
  return NFT_PATH.exec(url.pathname)?.[1] ?? null
}
