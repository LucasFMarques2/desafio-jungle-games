import { Link } from '@tanstack/react-router'
import { ArrowRightIcon } from 'lucide-react'
import { Skeleton } from '@/shared/ui/skeleton'
import { useFeatured } from '../hooks/use-catalog-queries'
import { catalogSearchDefaults } from '../model/catalog-search'
import { HeroCarousel } from './hero-carousel'

/** Topo da Início: chamada da marca + carrossel de NFTs em destaque. */
export function HeroSection() {
  const featured = useFeatured()

  return (
    <section
      aria-labelledby="hero-titulo"
      className="relative isolate overflow-hidden rounded-[30px] p-5 md:overflow-visible md:rounded-none md:p-0"
    >
      {/* Fundo do card no mobile (gradiente + círculos do Figma) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(135deg,rgb(210_138_76/0.2),rgb(210_138_76/0.1))] md:hidden"
      >
        <span className="absolute -top-8 -left-20 size-[248px] rounded-full bg-[linear-gradient(160deg,rgb(221_154_95/0.43),rgb(210_138_76/0.04))]" />
        <span className="absolute -top-2 left-[73px] size-[248px] rounded-full bg-[linear-gradient(160deg,rgb(221_154_95/0.37),rgb(210_138_76/0))]" />
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-6 md:min-h-[450px] md:grid-cols-[minmax(0,600px)_auto] md:justify-between md:gap-10">
        <div className="flex flex-col items-start gap-2 md:gap-6">
          <p className="text-xs font-medium text-foreground md:text-sm md:tracking-[1.4px]">
            Bem-vindo à Kurio
          </p>
          <h1
            id="hero-titulo"
            className="text-lg leading-[29px] font-bold text-foreground uppercase md:text-display md:leading-[70px]"
          >
            Seja dono da
            <br />
            cultura digital
          </h1>
          <p className="text-xs leading-5 text-text-secondary md:max-w-[520px] md:text-sm md:leading-6">
            Descubra, colecione e negocie NFTs de artistas e estúdios independentes, com origem
            verificada e preços transparentes.
          </p>
          <Link
            to="/"
            search={catalogSearchDefaults}
            hash="catalogo"
            resetScroll={false}
            className="group inline-flex items-center gap-1.5 rounded-sm text-xs font-bold text-text-accent uppercase md:mt-2 md:h-10 md:w-[140px] md:justify-center md:rounded-[6px] md:bg-primary md:text-base md:text-ink md:transition-colors md:hover:bg-primary/85"
          >
            Explorar
            <ArrowRightIcon aria-hidden="true" className="size-3.5 md:hidden" />
          </Link>
        </div>

        {featured.isPending ? (
          <div className="flex flex-col items-center gap-3 md:gap-7">
            <Skeleton className="size-[138px] rounded-2xl md:size-[450px] md:rounded-[24px]" />
            <span className="sr-only" role="status">
              Carregando destaques…
            </span>
          </div>
        ) : featured.data ? (
          <HeroCarousel slides={featured.data.hero} />
        ) : null}
      </div>
    </section>
  )
}
