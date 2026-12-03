import { useQueryClient } from '@tanstack/react-query'
import { getRouteApi, Link, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useAddToCart, useQuantityInCart } from '@/features/cart/hooks/use-cart'
import { NftQrCode } from '@/features/qr-scanner/components/nft-qr-code'
import { buildNftQrValue } from '@/features/qr-scanner/model/nft-qr'
import { collectionLabels, type NftDetail } from '@/shared/api/contracts/nft'
import { isApiError } from '@/shared/api/errors'
import { ComingSoon } from '@/shared/components/coming-soon'
import { QuantityStepper } from '@/shared/components/quantity-stepper'
import { RatingStars } from '@/shared/components/rating-stars'
import { ShopIcon, FavoriteIcon } from '@/shared/icons/icons'
import { formatRating } from '@/shared/lib/format-rating'
import { formatEth, isSameEth, multiplyEth } from '@/shared/lib/money/eth'
import { nftDetailKeys } from '../api/nft-detail-queries'
import { resolveEdition } from '../model/editions'
import { EditionPicker } from './edition-picker'
import { ShareLinks } from './share-links'

const route = getRouteApi('/nft/$nftId')

interface NftPurchasePanelProps {
  nft: NftDetail
  onShowReviews: () => void
}

function addToCartErrorMessage(error: unknown) {
  // Erros do contrato (4xx) já chegam com mensagem para o usuário (ex.: estoque insuficiente)
  if (isApiError(error) && error.status !== null && error.status < 500) return error.message
  return 'Não foi possível adicionar ao carrinho. Tente de novo.'
}

/**
 * Informações, edição, quantidade e compra.
 * No desktop as ações ficam no painel; no mobile, numa barra fixa no rodapé (como no Figma).
 */
export function NftPurchasePanel({ nft, onShowReviews }: NftPurchasePanelProps) {
  const search = route.useSearch()
  const navigateDetail = route.useNavigate()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const addToCart = useAddToCart()

  const edition = resolveEdition(nft, search.edicao)
  const inCart = useQuantityInCart(nft.id, edition.id)
  // O limite desconta o que já está no carrinho (o servidor confere de novo ao adicionar)
  const maxQuantity = Math.max(0, edition.available - inCart)
  const [rawQuantity, setQuantity] = useState(1)
  const quantity = Math.min(Math.max(rawQuantity, 1), Math.max(maxQuantity, 1))
  const canBuy = maxQuantity > 0
  const [added, setAdded] = useState(false)

  const total = multiplyEth(edition.priceEth, quantity)
  const showPrevious = nft.previousPriceEth !== null && isSameEth(edition.priceEth, nft.priceEth)

  function selectEdition(editionId: string) {
    setQuantity(1)
    setAdded(false)
    addToCart.reset()
    void navigateDetail({
      search: (previous) => ({ ...previous, edicao: editionId }),
      replace: true,
      resetScroll: false,
    })
  }

  function buy(goToCart: boolean) {
    setAdded(false)
    addToCart.mutate(
      { nftId: nft.id, editionId: edition.id, quantity },
      {
        onSuccess: () => {
          setQuantity(1)
          if (goToCart) void navigate({ to: '/carrinho' })
          else setAdded(true)
        },
        onError: (error) => {
          // Estoque mudou: busca o detalhe de novo para mostrar a disponibilidade real
          if (isApiError(error) && error.kind === 'availability_conflict') {
            void queryClient.invalidateQueries({ queryKey: nftDetailKeys.detail(nft.id) })
          }
        },
      },
    )
  }

  const availability =
    edition.available === 0
      ? 'Edição esgotada.'
      : maxQuantity === 0
        ? 'Você já tem todas as unidades disponíveis desta edição no carrinho.'
        : inCart > 0
          ? `${edition.available} disponíveis · ${inCart} no seu carrinho`
          : `${edition.available} ${edition.available === 1 ? 'disponível' : 'disponíveis'}`

  const feedback = addToCart.isError ? (
    <p role="alert" className="text-sm text-destructive">
      {addToCartErrorMessage(addToCart.error)}
    </p>
  ) : added ? (
    <p role="status" className="text-sm text-text-accent">
      Adicionado ao carrinho.{' '}
      <Link to="/carrinho" className="font-bold underline underline-offset-4">
        Ver carrinho
      </Link>
    </p>
  ) : null

  return (
    <div className="relative z-10 -mt-8 flex flex-col gap-6 rounded-t-[30px] bg-background px-6 pt-8 md:mt-0 md:rounded-none md:bg-transparent md:px-0 md:pt-0 lg:justify-between lg:self-stretch">
      {/* Título, preço e avaliações */}
      <div className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-4">
          <h1 className="text-lg leading-7 font-bold text-foreground md:text-[28px] md:leading-9">
            {nft.name}
          </h1>
          {/* Selo de nota do mobile */}
          <button
            type="button"
            onClick={onShowReviews}
            className="flex h-[27px] shrink-0 items-center gap-1 rounded-[8px] border border-border-soft px-2 text-sm text-foreground md:hidden"
          >
            <span aria-hidden="true" className="text-primary">
              ★
            </span>
            {formatRating(nft.rating.average)}
            <span className="text-text-secondary">({nft.rating.count})</span>
            <span className="sr-only">avaliações, ver todas</span>
          </button>
        </div>

        <div className="hidden flex-wrap items-center justify-between gap-3 md:flex">
          <p className="flex items-baseline gap-3 text-[22px] leading-6 font-bold text-text-accent">
            <span className="sr-only">Preço: </span>
            {formatEth(edition.priceEth)}
            {showPrevious && nft.previousPriceEth && (
              <>
                <span className="sr-only">, antes </span>
                <s className="text-lg font-normal text-brand-secondary">
                  {formatEth(nft.previousPriceEth)}
                </s>
              </>
            )}
          </p>
          <button
            type="button"
            onClick={onShowReviews}
            className="flex items-center gap-1 rounded-sm text-[15px] text-foreground underline-offset-4 hover:underline"
          >
            <RatingStars value={nft.rating.average} />
            {nft.rating.count} avaliações de colecionadores
          </button>
        </div>
        <hr className="hidden border-border-soft md:block" />
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="hidden text-[15px] leading-4 font-bold text-foreground md:block">
          Sobre este NFT:
        </h2>
        <p className="text-sm leading-6 text-text-secondary">{nft.description}</p>
      </div>

      <div className="flex flex-col gap-2">
        <EditionPicker editions={nft.editions} selectedId={edition.id} onSelect={selectEdition} />
        <p className="text-sm text-text-secondary">{availability}</p>
      </div>

      {/* Ações do desktop/tablet */}
      <div className="hidden flex-col gap-3 md:flex">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <QuantityStepper
            value={quantity}
            max={maxQuantity}
            onChange={setQuantity}
            disabled={!canBuy}
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => buy(true)}
              disabled={!canBuy || addToCart.isPending}
              className="h-10 w-[130px] rounded-[6px] bg-primary text-sm leading-5 font-bold text-ink uppercase transition-colors hover:bg-primary/85 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {addToCart.isPending
                ? 'Adicionando…'
                : edition.available === 0
                  ? 'Esgotado'
                  : 'Comprar'}
            </button>
            {/* Favoritos exigem login (etapa 3) */}
            <ComingSoon
              label={`Favoritar ${nft.name}`}
              className="flex h-10 w-[130px] items-center justify-center gap-2 rounded-[6px] border border-primary text-sm leading-5 font-medium text-text-accent"
            >
              <FavoriteIcon className="size-5" />
              Favoritar
            </ComingSoon>
          </div>
        </div>
        {/* Sempre visível: mudar a quantidade não empurra o resto do painel */}
        <p className="text-sm text-text-secondary">
          Total: <strong className="text-foreground">{formatEth(total)}</strong>
        </p>
        {feedback}
      </div>

      <div className="flex items-start justify-between gap-6">
        <div className="flex flex-col gap-3">
          <dl className="flex flex-col gap-3 text-[15px] text-brand-secondary">
            <div className="flex gap-1">
              <dt>ID do token:</dt>
              <dd>{nft.tokenId}</dd>
            </div>
            <div className="flex gap-1">
              <dt>Coleção:</dt>
              <dd>{collectionLabels[nft.collection]}</dd>
            </div>
            <div className="flex flex-wrap gap-1">
              <dt>Atributos:</dt>
              <dd>{nft.attributes.join(', ')}</dd>
            </div>
          </dl>
          <div className="hidden md:block">
            <ShareLinks name={nft.name} />
          </div>
        </div>
        {/* QR do NFT: lido pelo botão central do app no celular (ou pela câmera nativa) */}
        <figure className="hidden shrink-0 flex-col items-center gap-2 md:flex">
          <NftQrCode
            value={buildNftQrValue(nft.id)}
            label={`QR code do ${nft.name}`}
            size={104}
            className="rounded-[8px]"
          />
          <figcaption className="max-w-[120px] text-center text-2xs leading-4 text-text-secondary">
            Leia no app pelo celular
          </figcaption>
        </figure>
      </div>

      {/* Barra de compra fixa do mobile */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex flex-col gap-3 rounded-t-[30px] bg-surface-card px-6 pt-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-[0_-10px_15px_rgba(10,6,4,0.45)] md:hidden">
        {feedback}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span aria-hidden="true" className="text-[15px] text-foreground">
              Qtd.
            </span>
            <QuantityStepper
              size="sm"
              value={quantity}
              max={maxQuantity}
              onChange={setQuantity}
              disabled={!canBuy}
            />
          </div>
          <p className="text-base font-bold text-text-accent">
            <span className="sr-only">Total: </span>
            {formatEth(total)}
          </p>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => buy(true)}
            disabled={!canBuy || addToCart.isPending}
            className="h-[60px] flex-1 rounded-[15px] bg-primary text-base font-bold text-ink transition-colors hover:bg-primary/85 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {addToCart.isPending
              ? 'Adicionando…'
              : edition.available === 0
                ? 'Esgotado'
                : 'Comprar NFT'}
          </button>
          <button
            type="button"
            onClick={() => buy(false)}
            disabled={!canBuy || addToCart.isPending}
            aria-label="Adicionar ao carrinho"
            className="grid size-[60px] shrink-0 place-items-center rounded-[15px] border border-primary text-text-accent transition-colors hover:bg-primary/10 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ShopIcon />
          </button>
        </div>
      </div>
    </div>
  )
}
