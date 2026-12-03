import { useQuery } from '@tanstack/react-query'
import { getRouteApi, Link } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { isApiError } from '@/shared/api/errors'
import { QueryErrorState } from '@/shared/components/query-error-state'
import { usePrefersReducedMotion } from '@/shared/hooks/use-prefers-reduced-motion'
import { nftDetailQueryOptions } from '../api/nft-detail-queries'
import { NftDetailSkeleton } from '../components/nft-detail-skeleton'
import { NftDetailTabs } from '../components/nft-detail-tabs'
import { NftGallery } from '../components/nft-gallery'
import { NftNotFound } from '../components/nft-not-found'
import { NftPurchasePanel } from '../components/nft-purchase-panel'
import { RelatedNfts } from '../components/related-nfts'
import { DETAIL_TABS_ID, type DetailTab } from '../model/detail-tabs'

const route = getRouteApi('/nft/$nftId')

/** O `key` reinicia o estado da tela (galeria, quantidade, aba) ao ir de um NFT para outro. */
export function NftDetailPage() {
  const { nftId } = route.useParams()
  return <NftDetailContent key={nftId} nftId={nftId} />
}

function NftDetailContent({ nftId }: { nftId: string }) {
  const detail = useQuery(nftDetailQueryOptions(nftId))
  const reducedMotion = usePrefersReducedMotion()
  const [tab, setTab] = useState<DetailTab>('detalhes')
  const name = detail.data?.name

  useEffect(() => {
    if (!name) return
    const previous = document.title
    document.title = `${name} — GreenMint`
    return () => {
      document.title = previous
    }
  }, [name])

  if (detail.isPending) return <NftDetailSkeleton />

  if (!detail.data) {
    if (isApiError(detail.error) && detail.error.kind === 'not_found') return <NftNotFound />
    return (
      <div className="mx-auto w-full max-w-[1248px] px-6 pt-10">
        <QueryErrorState
          title="Não foi possível carregar este NFT"
          error={detail.error}
          onRetry={() => void detail.refetch()}
          isRetrying={detail.isFetching}
        />
      </div>
    )
  }

  const nft = detail.data

  function showReviews() {
    setTab('avaliacoes')
    document
      .getElementById(DETAIL_TABS_ID)
      ?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' })
  }

  return (
    <div className="mx-auto flex w-full max-w-[1248px] flex-col gap-16 pb-28 md:gap-24 md:px-6 md:pt-8 md:pb-0">
      <div className="flex flex-col gap-3">
        <nav aria-label="Trilha de navegação" className="hidden md:block">
          <ol className="flex flex-wrap items-center gap-1 text-[15px] leading-4 font-bold text-foreground">
            <li>
              <Link to="/" className="rounded-sm hover:text-text-accent">
                Início
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link to="/" hash="catalogo" className="rounded-sm hover:text-text-accent">
                Mercado
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="font-normal text-text-secondary">
              {nft.name}
            </li>
          </ol>
        </nav>

        <div className="grid md:gap-8 lg:grid-cols-[573px_minmax(0,1fr)]">
          <NftGallery nft={nft} />
          <NftPurchasePanel nft={nft} onShowReviews={showReviews} />
        </div>
      </div>

      <div className="flex flex-col gap-16 px-6 md:gap-24 md:px-0">
        <NftDetailTabs nft={nft} tab={tab} onTabChange={setTab} />
        <RelatedNfts nft={nft} />
      </div>
    </div>
  )
}
