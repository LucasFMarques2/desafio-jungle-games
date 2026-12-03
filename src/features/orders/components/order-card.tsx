import { Link } from '@tanstack/react-router'
import { XIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { catalogSearchDefaults } from '@/features/catalog/model/catalog-search'

/** Moldura do recibo (Figma: card central com faixa laranja no rodapé). Fechar volta à Início. */
export function OrderCard({ children, label }: { children: ReactNode; label: string }) {
  return (
    <article
      aria-label={label}
      className="relative mx-auto flex w-full max-w-[500px] flex-col overflow-hidden rounded-[8px] border border-border-soft bg-surface-card"
    >
      <Link
        to="/"
        search={catalogSearchDefaults}
        aria-label="Fechar e voltar ao início"
        className="absolute top-3 right-3 z-10 grid size-9 place-items-center rounded-full text-text-secondary transition-colors hover:text-text-accent"
      >
        <XIcon aria-hidden="true" className="size-5" />
      </Link>
      <div className="flex flex-col gap-6 px-5 pt-10 pb-8 md:px-5">{children}</div>
      <div aria-hidden="true" className="h-2.5 shrink-0 bg-primary" />
    </article>
  )
}
