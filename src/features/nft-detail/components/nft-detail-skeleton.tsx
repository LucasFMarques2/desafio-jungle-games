import { Skeleton } from '@/shared/ui/skeleton'

/** Mesmo esqueleto da tela (galeria + painel) para não haver salto de layout ao carregar. */
export function NftDetailSkeleton() {
  return (
    <div aria-busy="true" className="mx-auto w-full max-w-[1248px] md:px-6 md:pt-8">
      <p role="status" className="sr-only">
        Carregando NFT…
      </p>
      <Skeleton className="mb-3 hidden h-4 w-48 md:block" />
      <div className="grid gap-8 lg:grid-cols-[573px_minmax(0,1fr)]">
        <div className="flex gap-7 bg-surface-card px-7 pt-[67px] pb-14 md:bg-transparent md:p-0">
          <div className="hidden w-[100px] flex-col gap-4 md:flex">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="size-[100px] rounded-lg" />
            ))}
          </div>
          <Skeleton className="aspect-square flex-1 rounded-[24px] md:size-[444px] md:flex-none md:rounded-[6px]" />
        </div>
        <div className="flex flex-col gap-6 px-6 md:px-0">
          <Skeleton className="h-9 w-2/3" />
          <Skeleton className="hidden h-6 w-1/3 md:block" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-7 w-56" />
          <Skeleton className="hidden h-12 w-full md:block" />
          <Skeleton className="h-24 w-72" />
        </div>
      </div>
    </div>
  )
}
