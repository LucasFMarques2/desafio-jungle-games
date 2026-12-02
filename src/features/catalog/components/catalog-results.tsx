import { Link } from '@tanstack/react-router'
import { LoaderCircleIcon } from 'lucide-react'
import { CATALOG_PAGE_SIZE } from '@/shared/api/contracts/nft'
import { QueryErrorState } from '@/shared/components/query-error-state'
import { useCatalogList } from '../hooks/use-catalog-queries'
import { useCatalogSearch } from '../hooks/use-catalog-search'
import { countActiveFilters } from '../model/catalog-filters'
import { catalogSearchDefaults } from '../model/catalog-search'
import { CatalogPagination } from './catalog-pagination'
import { NftCard, NftCardSkeleton } from './nft-card'

const gridClass =
  'grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-3 md:gap-x-6 md:gap-y-12 lg:gap-x-[34px]'

/** Grid do catálogo com todos os estados: carregando, erro, vazio, página inexistente e resultados. */
export function CatalogResults() {
  const search = useCatalogSearch()
  const list = useCatalogList()

  if (list.isPending) {
    return (
      <div aria-busy="true">
        <p role="status" className="sr-only">
          Carregando NFTs…
        </p>
        <div className={gridClass}>
          {Array.from({ length: CATALOG_PAGE_SIZE }, (_, index) => (
            <NftCardSkeleton key={index} />
          ))}
        </div>
      </div>
    )
  }

  // Sem dados e sem carregamento = a primeira consulta falhou
  if (!list.data) {
    return (
      <QueryErrorState
        title="Não foi possível carregar os NFTs"
        error={list.error}
        onRetry={() => void list.refetch()}
        isRetrying={list.isFetching}
      />
    )
  }

  const { items, total, page, totalPages } = list.data
  // Lista anterior na tela enquanto a nova consulta carrega (keepPreviousData)
  const updating = list.isPlaceholderData
  const hasSearchOrFilters =
    Boolean(search.busca) || countActiveFilters(search) > 0 || search.aba !== 'todos'

  const status = updating
    ? 'Atualizando resultados…'
    : total === 0
      ? 'Nenhum NFT encontrado.'
      : `${total} ${total === 1 ? 'NFT encontrado' : 'NFTs encontrados'}, página ${page} de ${totalPages}.`

  return (
    <div className="flex flex-1 flex-col gap-10 md:gap-12">
      <p role="status" className="sr-only">
        {status}
      </p>

      {search.busca && !updating && (
        <p className="-mb-4 text-sm text-text-secondary md:-mb-6">
          Resultados para <strong className="text-foreground">“{search.busca}”</strong>
        </p>
      )}

      {total === 0 ? (
        <EmptyState hasSearchOrFilters={hasSearchOrFilters} />
      ) : items.length === 0 ? (
        <OutOfRangeState totalPages={totalPages} />
      ) : (
        <div className="relative">
          {list.isFetching && (
            <span className="absolute -top-8 right-0 inline-flex items-center gap-1.5 text-xs text-text-secondary md:-top-9">
              <LoaderCircleIcon aria-hidden="true" className="size-3.5 animate-spin" />
              Atualizando
            </span>
          )}
          <ul
            aria-label="NFTs à venda"
            aria-busy={updating}
            className={`${gridClass} transition-opacity ${updating ? 'opacity-60' : ''}`}
          >
            {items.map((nft, index) => (
              <li key={nft.id}>
                <NftCard nft={nft} priority={index < 3} />
              </li>
            ))}
          </ul>
        </div>
      )}

      {list.isError && (
        <p role="alert" className="text-center text-sm text-destructive">
          Não foi possível atualizar a lista. Os resultados podem estar desatualizados.
        </p>
      )}

      {/* mt-auto: a paginação fica rente ao fim da lateral quando o grid é mais baixo que ela */}
      {items.length > 0 && (
        <div className="mt-auto">
          <CatalogPagination page={page} totalPages={totalPages} />
        </div>
      )}
    </div>
  )
}

function EmptyState({ hasSearchOrFilters }: { hasSearchOrFilters: boolean }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border-soft px-6 py-14 text-center">
      <p className="text-lg font-bold text-foreground">
        {hasSearchOrFilters ? 'Nenhum NFT encontrado' : 'Nenhum NFT à venda no momento'}
      </p>
      <p className="max-w-md text-sm leading-6 text-text-secondary">
        {hasSearchOrFilters
          ? 'Tente outro termo de busca ou remova alguns filtros.'
          : 'Novas coleções chegam toda semana. Volte em breve.'}
      </p>
      {hasSearchOrFilters && (
        <Link
          to="/"
          search={catalogSearchDefaults}
          hash="catalogo"
          resetScroll={false}
          className="mt-2 inline-flex h-10 items-center rounded-[6px] bg-primary px-5 text-base font-bold text-ink transition-colors hover:bg-primary/85"
        >
          Ver todos os NFTs
        </Link>
      )}
    </div>
  )
}

function OutOfRangeState({ totalPages }: { totalPages: number }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border-soft px-6 py-14 text-center">
      <p className="text-lg font-bold text-foreground">Esta página não existe</p>
      <p className="text-sm leading-6 text-text-secondary">
        O catálogo tem {totalPages} {totalPages === 1 ? 'página' : 'páginas'} com esses filtros.
      </p>
      <Link
        from="/"
        to="/"
        search={(previous) => ({ ...previous, pagina: totalPages })}
        hash="catalogo"
        resetScroll={false}
        className="mt-2 inline-flex h-10 items-center rounded-[6px] bg-primary px-5 text-base font-bold text-ink transition-colors hover:bg-primary/85"
      >
        Ir para a última página
      </Link>
    </div>
  )
}
