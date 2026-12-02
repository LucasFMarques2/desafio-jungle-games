import { Link } from '@tanstack/react-router'
import { ArrowRightIcon } from 'lucide-react'
import { NftImage } from '@/shared/components/nft-image'
import { staticArtwork, type ArtworkKey } from '../lib/static-artwork'
import { catalogSearchDefaults } from '../model/catalog-search'

const promos: Array<{ title: string; text: string; artwork: ArtworkKey }> = [
  {
    title: 'Descubra novas coleções',
    text: 'Drops selecionados de artistas digitais, fotógrafos e estúdios independentes, toda semana.',
    artwork: 'neon-vessel',
  },
  {
    title: 'Colecione com segurança',
    text: 'Cada NFT tem origem verificada, histórico de preços e edições com estoque transparente.',
    artwork: 'golden-beat',
  },
]

/** Faixa com as duas promoções. "Explorar" leva para todos os NFTs. */
export function PromoBanners() {
  return (
    <section aria-label="Promoções" className="grid gap-6 lg:grid-cols-2 lg:gap-7">
      {promos.map((promo) => (
        <article
          key={promo.title}
          className="relative isolate grid grid-cols-[minmax(0,140px)_minmax(0,1fr)] items-center gap-4 overflow-hidden rounded-lg bg-surface-card p-4 sm:grid-cols-[minmax(0,218px)_minmax(0,1fr)] md:gap-6 md:p-4 lg:h-[250px]"
        >
          {/* Círculos decorativos do canto inferior esquerdo (Figma) */}
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-0 -z-10 h-[250px] w-[586px] max-w-none"
            viewBox="0 0 586 250"
            fill="none"
          >
            <circle cx="-63" cy="270" r="127" strokeWidth="2" stroke="#d28a4c" />
            <circle cx="-71" cy="262" r="127.5" stroke="#d28a4c" />
          </svg>

          <div className="aspect-square overflow-hidden rounded-[18px]">
            <NftImage
              image={staticArtwork(promo.artwork, '')}
              alt=""
              sizes="(min-width: 640px) 218px, 140px"
              className="size-full object-cover"
            />
          </div>

          <div className="flex flex-col items-end gap-3 text-right md:gap-4 md:pr-4">
            <h2 className="text-base leading-6 font-bold text-foreground md:text-lg">
              {promo.title}
            </h2>
            <p className="text-xs leading-5 text-text-secondary md:text-sm md:leading-6">
              {promo.text}
            </p>
            {/* Margem própria para não colar no texto (comentário #27) */}
            <Link
              to="/"
              search={catalogSearchDefaults}
              hash="catalogo"
              resetScroll={false}
              aria-label={`Explorar: ${promo.title}`}
              className="mt-1 inline-flex h-10 w-[140px] items-center justify-center gap-2 rounded-[6px] bg-primary text-base font-bold text-ink transition-colors hover:bg-primary/85"
            >
              Explorar
              <ArrowRightIcon aria-hidden="true" className="size-4" />
            </Link>
          </div>
        </article>
      ))}
    </section>
  )
}
