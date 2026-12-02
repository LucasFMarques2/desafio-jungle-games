import { Link } from '@tanstack/react-router'
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/utils'
import { paginationRange } from '../model/pagination'

interface CatalogPaginationProps {
  page: number
  totalPages: number
}

const itemClass =
  'grid size-[35px] place-items-center rounded-[4px] border text-base tabular-nums transition-colors'

/** Paginação por links (?pagina=N): funciona com voltar/avançar e abre em nova aba. */
export function CatalogPagination({ page, totalPages }: CatalogPaginationProps) {
  if (totalPages <= 1) return null

  return (
    <nav aria-label="Paginação do catálogo" className="flex justify-center md:justify-end">
      <ul className="flex flex-wrap items-center justify-center gap-2 md:justify-end">
        {/* "Anterior" aparece sempre; desabilitado na primeira página (comentário #7) */}
        <li>
          <PageLink page={page - 1} disabled={page <= 1} label="Página anterior">
            <ChevronLeftIcon aria-hidden="true" className="size-4" />
          </PageLink>
        </li>
        {paginationRange(page, totalPages).map((item, index) =>
          item === 'gap' ? (
            <li key={`gap-${index}`} aria-hidden="true" className="px-1 text-text-secondary">
              …
            </li>
          ) : (
            <li key={item}>
              <PageLink page={item} current={item === page} label={`Página ${item}`}>
                {item}
              </PageLink>
            </li>
          ),
        )}
        <li>
          <PageLink page={page + 1} disabled={page >= totalPages} label="Próxima página">
            <ChevronRightIcon aria-hidden="true" className="size-4" />
          </PageLink>
        </li>
      </ul>
    </nav>
  )
}

interface PageLinkProps {
  page: number
  label: string
  children: ReactNode
  current?: boolean
  disabled?: boolean
}

function PageLink({ page, label, children, current = false, disabled = false }: PageLinkProps) {
  if (disabled) {
    return (
      <span
        role="link"
        aria-disabled="true"
        aria-label={label}
        className={cn(
          itemClass,
          'cursor-not-allowed border-border text-muted-foreground opacity-50',
        )}
      >
        {children}
      </span>
    )
  }

  return (
    <Link
      from="/"
      to="/"
      search={(previous) => ({ ...previous, pagina: page })}
      hash="catalogo"
      resetScroll={false}
      aria-label={label}
      aria-current={current ? 'page' : undefined}
      className={cn(
        itemClass,
        current
          ? 'border-primary bg-primary text-lg font-bold text-ink'
          : 'border-border-soft text-foreground hover:border-primary hover:text-text-accent',
      )}
    >
      {children}
    </Link>
  )
}
