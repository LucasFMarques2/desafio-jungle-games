import { ArrowRightIcon } from 'lucide-react'
import { ComingSoon } from '@/shared/components/coming-soon'
import { NftImage } from '@/shared/components/nft-image'
import { staticArtwork, type ArtworkKey } from '../lib/static-artwork'

const posts: Array<{
  title: string
  excerpt: string
  date: string
  readMinutes: number
  artwork: ArtworkKey
}> = [
  {
    title: 'Como avaliar a raridade de um NFT',
    excerpt: 'Edições, histórico de vendas e atributos: o que olhar antes de comprar.',
    date: '2026-11-27',
    readMinutes: 5,
    artwork: 'emerald-ape',
  },
  {
    title: 'Carteiras digitais para iniciantes',
    excerpt: 'Um passo a passo para guardar seus colecionáveis com segurança.',
    date: '2026-11-20',
    readMinutes: 7,
    artwork: 'sage-nomad',
  },
  {
    title: 'Por dentro de um drop de colecionáveis',
    excerpt: 'Conversamos com um estúdio independente sobre lançar a primeira coleção.',
    date: '2026-11-12',
    readMinutes: 6,
    artwork: 'neon-vessel',
  },
  {
    title: 'Ethereum, Polygon ou Solana?',
    excerpt: 'As diferenças de taxas e velocidade entre as redes aceitas na Kurio.',
    date: '2026-11-03',
    readMinutes: 4,
    artwork: 'golden-beat',
  },
]

const dateFormat = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

/** Prévia do blog. Os artigos ainda não existem: "Ler mais" mostra "Em breve". */
export function BlogSection() {
  return (
    <section aria-labelledby="blog-titulo" className="flex flex-col gap-8 md:gap-10">
      <header className="flex flex-col items-center gap-2 text-center">
        <h2
          id="blog-titulo"
          className="text-xl font-bold text-foreground md:text-[28px] md:leading-9"
        >
          Do nosso blog
        </h2>
        <p className="max-w-lg text-xs leading-5 text-text-secondary md:text-sm md:leading-6">
          Guias, entrevistas e novidades do mercado de colecionáveis digitais.
        </p>
      </header>

      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {posts.map((post) => (
          <li key={post.title}>
            <article className="flex h-full flex-col overflow-hidden rounded-lg bg-surface-card">
              <div className="h-[195px] overflow-hidden">
                <NftImage
                  image={staticArtwork(post.artwork, '')}
                  alt=""
                  sizes="(min-width: 1024px) 268px, (min-width: 640px) 50vw, 100vw"
                  className="size-full object-cover"
                />
              </div>
              <div className="flex flex-1 flex-col gap-2 p-4">
                <p className="flex flex-wrap gap-x-2 text-xs font-medium text-text-secondary">
                  <time dateTime={post.date} className="whitespace-nowrap">
                    {dateFormat.format(new Date(post.date))}
                  </time>
                  <span aria-hidden="true">·</span>
                  <span className="whitespace-nowrap">{post.readMinutes} min de leitura</span>
                </p>
                <h3 className="text-base leading-6 font-bold text-foreground">{post.title}</h3>
                <p className="flex-1 text-xs leading-5 text-text-secondary">{post.excerpt}</p>
                <ComingSoon
                  label={`Ler mais: ${post.title}`}
                  className="mt-1 inline-flex w-fit items-center gap-1 text-xs font-bold text-text-accent"
                >
                  Ler mais
                  <ArrowRightIcon aria-hidden="true" className="size-3.5" />
                </ComingSoon>
              </div>
            </article>
          </li>
        ))}
      </ul>
    </section>
  )
}
