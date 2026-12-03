import { Dialog } from '@base-ui/react/dialog'
import { XIcon } from 'lucide-react'
import type { NftImage as NftImageData } from '@/shared/api/contracts/nft'
import { NftImage } from '@/shared/components/nft-image'

interface ImageZoomDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  image: NftImageData
  title: string
}

/** Imagem ampliada em tela cheia. Esc, clique fora e o botão fecham; o foco volta para a lupa. */
export function ImageZoomDialog({ open, onOpenChange, image, title }: ImageZoomDialogProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/80 transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 z-50 w-[min(92vw,85dvh,900px)] -translate-x-1/2 -translate-y-1/2 transition duration-200 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
          <Dialog.Title className="sr-only">{title}</Dialog.Title>
          <NftImage
            image={image}
            sizes="(min-width: 1024px) 900px, 92vw"
            priority
            className="aspect-square w-full rounded-[24px] object-cover"
          />
          <Dialog.Close
            aria-label="Fechar imagem ampliada"
            className="absolute -top-3 -right-3 grid size-10 place-items-center rounded-full border border-border-soft bg-surface-card text-foreground transition-colors hover:text-text-accent"
          >
            <XIcon aria-hidden="true" className="size-5" />
          </Dialog.Close>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
