import {
  collectionSlugs,
  networkSlugs,
  type CollectionSlug,
  type NetworkSlug,
  type NftImage,
  type NftSummary,
  type Rarity,
} from '@/shared/api/contracts/nft'
import { createRandom } from '../utils/random'

/**
 * Catálogo simulado: 36 NFTs (4 páginas de 9), gerados de forma determinística
 * (mesma semente, mesmos dados) a partir das 4 artes do Figma.
 * Os 9 primeiros reproduzem o grid do Figma e são os mais recentes (aparecem na página 1).
 */

/** Data de referência fixa: "Novos lançamentos" e as datas não dependem do relógio da máquina. */
export const CATALOG_REFERENCE_DATE = Date.parse('2026-12-01T12:00:00.000Z')
const DAY = 24 * 60 * 60 * 1000

export interface MockEdition {
  id: string
  label: string
  supply: number | null
  priceEth: string
  available: number
}

export interface MockNft extends NftSummary {
  description: string
  editions: MockEdition[]
}

type ArtworkKey = 'emerald-ape' | 'sage-nomad' | 'neon-vessel' | 'golden-beat'

const artworkAlt: Record<ArtworkKey, string> = {
  'emerald-ape': 'Macaco de óculos escuros redondos e jaqueta college verde',
  'sage-nomad': 'Gorila de chapéu bucket verde e moletom roxo',
  'neon-vessel': 'Gorila de cabelo preto, blazer bege e blusa de gola alta verde',
  'golden-beat': 'Macaco dourado com fones de ouvido verdes e jaqueta clara',
}

const IMAGE_WIDTHS = [240, 360, 480, 720, 960]

function imageFor(artwork: ArtworkKey): NftImage {
  return {
    alt: artworkAlt[artwork],
    variants: IMAGE_WIDTHS.map((width) => ({ url: `/images/nfts/${artwork}-${width}.webp`, width })),
  }
}

/** Itens que aparecem no grid do Figma, na mesma ordem. */
const figmaItems: Array<{
  name: string
  number: string
  artwork: ArtworkKey
  price: string
  previous: string | null
}> = [
  { name: 'Emerald Ape', number: '042', artwork: 'emerald-ape', price: '1.19', previous: null },
  { name: 'Sage Nomad', number: '009', artwork: 'sage-nomad', price: '1.69', previous: null },
  { name: 'Neon Vessel', number: '552', artwork: 'neon-vessel', price: '1.99', previous: '2.29' },
  { name: 'Cosmic Bloom', number: '118', artwork: 'sage-nomad', price: '1.29', previous: null },
  { name: 'Violet Nomad', number: '314', artwork: 'sage-nomad', price: '1.39', previous: null },
  { name: 'Ivory Baron', number: '088', artwork: 'neon-vessel', price: '1.79', previous: null },
  { name: 'Golden Beat', number: '207', artwork: 'golden-beat', price: '0.99', previous: null },
  { name: 'Golden Echo', number: '231', artwork: 'golden-beat', price: '0.89', previous: null },
  { name: 'Golden Signal', number: '160', artwork: 'golden-beat', price: '0.39', previous: null },
]

const prefixes = ['Amber', 'Copper', 'Onyx', 'Rustic', 'Velvet', 'Crimson', 'Lunar', 'Jade', 'Solar']
const nouns: Array<{ noun: string; artwork: ArtworkKey }> = [
  { noun: 'Ape', artwork: 'emerald-ape' },
  { noun: 'Drifter', artwork: 'sage-nomad' },
  { noun: 'Sentinel', artwork: 'neon-vessel' },
  { noun: 'Pulse', artwork: 'golden-beat' },
]

const GENERATED_COUNT = 27

function pick<T>(random: () => number, items: readonly T[]): T {
  return items[Math.floor(random() * items.length)] as T
}

function toPrice(cents: number) {
  return (cents / 100).toFixed(2)
}

function slugify(text: string) {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

function rarityFor(roll: number): Rarity {
  if (roll < 0.1) return 'lendario'
  if (roll < 0.4) return 'raro'
  return 'comum'
}

function buildEditions(id: string, basePrice: string, random: () => number, soldOut: boolean): MockEdition[] {
  const baseCents = Math.round(Number(basePrice) * 100)
  // A primeira edição é a mais barata e define o preço do card ("a partir de")
  const templates = [
    { label: 'Aberta', supply: null, factor: 1 },
    { label: '1/50', supply: 50, factor: 1.25 },
    { label: '1/10', supply: 10, factor: 1.6 },
  ]
  const count = 1 + Math.floor(random() * templates.length)
  return templates.slice(0, count).map((template, index) => ({
    id: `${id}-e${index + 1}`,
    label: template.label,
    supply: template.supply,
    priceEth: toPrice(Math.max(2, Math.round(baseCents * template.factor))),
    available: soldOut ? 0 : 1 + Math.floor(random() * 5),
  }))
}

function totalAvailable(editions: MockEdition[]) {
  return editions.reduce((total, edition) => total + edition.available, 0)
}

export function createNftFixtures(seed = 42): MockNft[] {
  const random = createRandom(seed)
  const nfts: MockNft[] = []

  const base = (name: string, number: string, artwork: ArtworkKey, listedDaysAgo: number) => {
    const id = slugify(`${name} ${number}`)
    const collection: CollectionSlug = pick(random, collectionSlugs)
    const network: NetworkSlug = pick(random, networkSlugs)
    return {
      id,
      name: `${name} #${number}`,
      tokenId: `#${number.padStart(4, '0')}`,
      collection,
      network,
      image: imageFor(artwork),
      rarity: rarityFor(random()),
      listedAt: new Date(CATALOG_REFERENCE_DATE - listedDaysAgo * DAY).toISOString(),
      trending: random() < 0.3,
      version: 1,
      description: `Um colecionável digital de ${name}, finalizado à mão e registrado na rede.`,
    }
  }

  figmaItems.forEach((item, index) => {
    const data = base(item.name, item.number, item.artwork, index * 0.5)
    const editions = buildEditions(data.id, item.price, random, false)
    nfts.push({
      ...data,
      priceEth: item.price,
      previousPriceEth: item.previous,
      available: totalAvailable(editions),
      editions,
    })
  })

  for (let index = 0; index < GENERATED_COUNT; index++) {
    const prefix = prefixes[index % prefixes.length] as string
    const { noun, artwork } = nouns[index % nouns.length] as (typeof nouns)[number]
    const number = String(100 + Math.floor(random() * 900))
    const data = base(`${prefix} ${noun}`, number, artwork, 6 + index * 4)
    const price = toPrice(2 + Math.floor(random() * 1228))
    const previous = random() < 0.2 ? toPrice(Math.round(Number(price) * 100 * (1.1 + random() * 0.3))) : null
    // Dois NFTs esgotados para exercitar "edição indisponível"
    const soldOut = index === 4 || index === 17
    const editions = buildEditions(data.id, price, random, soldOut)
    nfts.push({
      ...data,
      priceEth: price,
      previousPriceEth: previous,
      available: totalAvailable(editions),
      editions,
    })
  }

  return nfts
}

/** Recorta só os campos do contrato público (sem edições e descrição). */
export function toNftSummary(nft: MockNft): NftSummary {
  return {
    id: nft.id,
    name: nft.name,
    tokenId: nft.tokenId,
    collection: nft.collection,
    network: nft.network,
    priceEth: nft.priceEth,
    previousPriceEth: nft.previousPriceEth,
    image: nft.image,
    rarity: nft.rarity,
    listedAt: nft.listedAt,
    trending: nft.trending,
    available: nft.available,
    version: nft.version,
  }
}
