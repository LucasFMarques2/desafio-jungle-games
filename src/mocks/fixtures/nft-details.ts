import {
  collectionLabels,
  networkLabels,
  type NftDetail,
  type NftImage,
} from '@/shared/api/contracts/nft'
import { createRandom } from '../utils/random'
import { CATALOG_REFERENCE_DATE, toNftSummary, type MockNft } from './nfts'

/**
 * Campos do detalhe que não mudam com o tempo (texto, atributos, avaliações...).
 * São derivados do id de forma determinística, então não precisam ficar no banco simulado:
 * preço e estoque (que mudam) continuam vindo do MockNft.
 */

type ArtworkKey = 'emerald-ape' | 'sage-nomad' | 'neon-vessel' | 'golden-beat'
const ARTWORKS: ArtworkKey[] = ['emerald-ape', 'sage-nomad', 'neon-vessel', 'golden-beat']

const artworkTraits: Record<ArtworkKey, string[]> = {
  'emerald-ape': ['Óculos', 'Esmeralda'],
  'sage-nomad': ['Chapéu bucket', 'Moletom roxo'],
  'neon-vessel': ['Blazer', 'Gola alta'],
  'golden-beat': ['Fones de ouvido', 'Dourado'],
}

const rarityTrait = { comum: 'Comum', raro: 'Raro', lendario: 'Lendário' } as const

const creators = ['Nova Sato', 'Ana Ribeiro', 'Kai Moreno', 'Lia Tanaka', 'Theo Almeida']
const reviewers = ['Marina C.', 'João P.', 'Rafa L.', 'Beatriz M.', 'Diego S.', 'Camila R.']
const comments = [
  'Arte impecável, os detalhes em alta resolução são ainda melhores do que na prévia.',
  'Entrega instantânea na carteira e procedência clara. Compraria de novo.',
  'Uma das peças mais bonitas da coleção. Os atributos raros fazem diferença.',
  'Ótimo custo-benefício para uma edição limitada.',
  'Acompanho o criador há tempos e essa obra superou as anteriores.',
]

const DAY = 24 * 60 * 60 * 1000

/** Hash simples (FNV-1a) para virar semente a partir do id. */
function hash(text: string) {
  let value = 2166136261
  for (let index = 0; index < text.length; index++) {
    value ^= text.charCodeAt(index)
    value = Math.imul(value, 16777619)
  }
  return value >>> 0
}

function artworkOf(nft: MockNft): ArtworkKey {
  const url = nft.image.variants[0]?.url ?? ''
  return ARTWORKS.find((key) => url.includes(`/${key}-`)) ?? 'emerald-ape'
}

/**
 * Galeria: a mesma arte repetida, como no Figma (demonstração das miniaturas).
 * Um backend real mandaria vistas diferentes; a tela já trata cada imagem de forma independente.
 */
const GALLERY_SIZE = 4

function galleryOf(nft: MockNft): NftImage[] {
  return Array.from({ length: GALLERY_SIZE }, (_, index) => ({
    ...nft.image,
    alt: index === 0 ? nft.image.alt : `${nft.image.alt} (vista ${index + 1})`,
  }))
}

export function toNftDetail(nft: MockNft): NftDetail {
  const random = createRandom(hash(nft.id))
  const artwork = artworkOf(nft)
  const creator = creators[Math.floor(random() * creators.length)] as string
  const collection = collectionLabels[nft.collection]
  const firstEdition = nft.editions[0]?.label ?? 'Aberta'

  // O item principal do Figma tem os números do layout (4.8 com 19 avaliações)
  const isFigmaItem = nft.id === 'emerald-ape-042'
  const count = isFigmaItem ? 19 : 3 + Math.floor(random() * 38)
  const average = isFigmaItem ? 4.8 : Math.round((3.8 + random() * 1.2) * 10) / 10

  const reviews = Array.from({ length: Math.min(3, count) }, (_, index) => ({
    id: `${nft.id}-r${index + 1}`,
    author: reviewers[Math.floor(random() * reviewers.length)] as string,
    rating: Math.min(5, Math.max(3, Math.round(average + (random() - 0.5)))),
    comment: comments[Math.floor(random() * comments.length)] as string,
    createdAt: new Date(CATALOG_REFERENCE_DATE - (index * 5 + 1) * DAY).toISOString(),
  }))

  const address = Array.from({ length: 40 }, () => Math.floor(random() * 16).toString(16)).join('')

  return {
    ...toNftSummary(nft),
    description: `Um colecionável digital finalizado à mão da coleção ${collection}, verificado na ${networkLabels[nft.network]}, com arte desbloqueável e acesso para colecionadores.`,
    story: [
      `${nft.name} é uma obra digital ${firstEdition.toLowerCase()} finalizada à mão da coleção ${collection}. Cada atributo fica armazenado nos metadados do token e é verificado na ${networkLabels[nft.network]}. A obra explora identidade, movimento e luz em um mundo digital sem fronteiras.`,
      `A propriedade inclui a arte em alta resolução, lançamentos exclusivos para colecionadores e um registro permanente de procedência na rede. ${creator} recebe 5% de direitos autorais nas vendas secundárias, apoiando novos trabalhos e lançamentos da comunidade.`,
    ],
    attributes: [...artworkTraits[artwork], rarityTrait[nft.rarity]],
    creator: { name: creator },
    royaltyPercent: 5,
    contract: { address: `0x${address}`, standard: 'ERC-721' },
    gallery: galleryOf(nft),
    editions: nft.editions.map((edition) => ({ ...edition })),
    rating: { average, count },
    reviews,
  }
}
