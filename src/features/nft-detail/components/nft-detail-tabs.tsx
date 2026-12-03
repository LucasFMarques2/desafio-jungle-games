import { Tabs } from '@base-ui/react/tabs'
import { networkLabels, type NftDetail } from '@/shared/api/contracts/nft'
import { RatingStars } from '@/shared/components/rating-stars'
import { formatRating } from '@/shared/lib/format-rating'
import { cn } from '@/shared/lib/utils'
import { DETAIL_TABS_ID, type DetailTab } from '../model/detail-tabs'
import { shortAddress } from '../model/editions'

interface NftDetailTabsProps {
  nft: NftDetail
  tab: DetailTab
  onTabChange: (tab: DetailTab) => void
}

const reviewDate = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

const tabClass =
  'relative rounded-sm pb-3 text-[15px] leading-4 whitespace-nowrap md:text-[17px] after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:rounded-full'

/** Abas "Detalhes do NFT" e "Avaliações de colecionadores" (setas do teclado trocam a aba). */
export function NftDetailTabs({ nft, tab, onTabChange }: NftDetailTabsProps) {
  return (
    <section id={DETAIL_TABS_ID} aria-label="Informações do NFT" className="scroll-mt-6">
      <Tabs.Root value={tab} onValueChange={(value) => onTabChange(value as DetailTab)}>
        <Tabs.List className="flex gap-6 overflow-x-auto overflow-y-hidden border-b border-border-soft [scrollbar-width:none] md:gap-8 [&::-webkit-scrollbar]:hidden">
          <Tabs.Tab
            value="detalhes"
            className={cn(
              tabClass,
              tab === 'detalhes'
                ? 'font-bold text-text-accent after:bg-text-accent'
                : 'text-foreground hover:text-text-accent',
            )}
          >
            Detalhes do NFT
          </Tabs.Tab>
          <Tabs.Tab
            value="avaliacoes"
            className={cn(
              tabClass,
              tab === 'avaliacoes'
                ? 'font-bold text-text-accent after:bg-text-accent'
                : 'text-foreground hover:text-text-accent',
            )}
          >
            Avaliações de colecionadores ({nft.rating.count})
          </Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="detalhes" className="flex flex-col gap-3 pt-3 text-sm leading-6">
          {nft.story.map((paragraph) => (
            <p key={paragraph.slice(0, 32)} className="text-text-secondary">
              {paragraph}
            </p>
          ))}
          {/* No Figma os valores de "Contrato" e "Direitos autorais" estão trocados: aqui cada um no seu lugar */}
          <dl className="mt-3 flex flex-col gap-3">
            <div>
              <dt className="font-bold text-foreground">Rede:</dt>
              <dd className="text-text-secondary">
                Cunhado na {networkLabels[nft.network]} com procedência imutável e metadados
                armazenados no IPFS.
              </dd>
            </div>
            <div>
              <dt className="font-bold text-foreground">Contrato:</dt>
              <dd className="text-text-secondary">
                <span title={nft.contract.address}>{shortAddress(nft.contract.address)}</span> •
                Contrato inteligente {nft.contract.standard} verificado.
              </dd>
            </div>
            <div>
              <dt className="font-bold text-foreground">Direitos autorais:</dt>
              <dd className="text-text-secondary">
                {nft.royaltyPercent}% para {nft.creator.name} nas vendas secundárias, pagos
                automaticamente pelos mercados compatíveis.
              </dd>
            </div>
          </dl>
        </Tabs.Panel>

        <Tabs.Panel value="avaliacoes" className="flex flex-col gap-6 pt-5">
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-[28px] leading-8 font-bold text-foreground">
              {formatRating(nft.rating.average)}
            </p>
            <RatingStars value={nft.rating.average} />
            <p className="text-sm text-text-secondary">
              {nft.rating.count} {nft.rating.count === 1 ? 'avaliação' : 'avaliações'}
            </p>
          </div>

          {nft.reviews.length === 0 ? (
            <p className="text-sm text-text-secondary">Este NFT ainda não tem avaliações.</p>
          ) : (
            <>
              <ul className="flex flex-col divide-y divide-border">
                {nft.reviews.map((review) => (
                  <li key={review.id} className="flex flex-col gap-2 py-4 first:pt-0">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <p className="text-sm font-bold text-foreground">{review.author}</p>
                      <RatingStars value={review.rating} starClassName="size-3" />
                      <time dateTime={review.createdAt} className="text-xs text-text-secondary">
                        {reviewDate.format(new Date(review.createdAt))}
                      </time>
                    </div>
                    <p className="text-sm leading-6 text-text-secondary">{review.comment}</p>
                  </li>
                ))}
              </ul>
              {nft.rating.count > nft.reviews.length && (
                <p className="text-xs text-text-secondary">
                  Mostrando as {nft.reviews.length} avaliações mais recentes de {nft.rating.count}.
                </p>
              )}
            </>
          )}
        </Tabs.Panel>
      </Tabs.Root>
    </section>
  )
}
