const NFT_PATH = /^\/nft\/([a-z0-9-]{1,80})\/?$/

export function buildNftQrValue(nftId: string, origin = window.location.origin) {
  return `${origin}/nft/${encodeURIComponent(nftId)}`
}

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
