import { useState } from 'react'
import { ScanIcon } from '@/shared/icons/icons'
import { Sheet, SheetContent, SheetTrigger } from '@/shared/ui/sheet'
import { QrScannerPanel } from './qr-scanner-panel'

/** Botão central da barra do mobile: abre o leitor de QR em tela cheia. */
export function QrScannerButton({ className }: { className?: string }) {
  const [open, setOpen] = useState(false)

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={<button type="button" aria-label="Ler QR code de um NFT" className={className} />}
      >
        <ScanIcon />
      </SheetTrigger>
      <SheetContent side="bottom" className="h-dvh max-h-dvh gap-0 border-0 bg-ink">
        {open && <QrScannerPanel onClose={() => setOpen(false)} />}
      </SheetContent>
    </Sheet>
  )
}
