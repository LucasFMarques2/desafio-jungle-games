import { BlogSection } from '../components/blog-section'
import { CatalogFilters } from '../components/catalog-filters'
import { CatalogResults } from '../components/catalog-results'
import { CatalogToolbar } from '../components/catalog-toolbar'
import { HeroSection } from '../components/hero-section'
import { MobileCatalogBar } from '../components/mobile-catalog-bar'
import { PromoBanners } from '../components/promo-banners'
import { SpotlightCard } from '../components/spotlight-card'

/** Início: destaques, catálogo com filtros na URL, promoções e blog. */
export function HomePage() {
  return (
    <div className="mx-auto flex w-full max-w-[1248px] flex-col gap-6 px-3 pt-4 md:gap-20 md:px-6 md:pt-10 lg:gap-24">
      <div className="flex flex-col gap-6 md:gap-10">
        <MobileCatalogBar />
        <HeroSection />
      </div>

      <section
        id="catalogo"
        aria-labelledby="catalogo-titulo"
        className="grid scroll-mt-6 gap-6 lg:grid-cols-[310px_minmax(0,1fr)] lg:gap-12"
      >
        <h2 id="catalogo-titulo" className="sr-only">
          Catálogo de NFTs
        </h2>

        <aside aria-label="Filtros e destaque" className="hidden lg:flex lg:flex-col lg:gap-12">
          <CatalogFilters className="rounded-lg bg-surface-card p-5" />
          <SpotlightCard />
        </aside>

        <div className="flex min-w-0 flex-col gap-6 md:gap-8">
          <CatalogToolbar />
          <CatalogResults />
        </div>
      </section>

      <PromoBanners />
      <BlogSection />
    </div>
  )
}
