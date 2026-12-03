import { useNavigate } from '@tanstack/react-router'
import { ImageIcon } from 'lucide-react'
import { useId, useState, type ChangeEvent } from 'react'
import { SheetDescription, SheetTitle } from '@/shared/ui/sheet'
import { useCameraScanner, type CameraStatus } from '../hooks/use-camera-scanner'
import { createQrDetector } from '../lib/qr-detector'
import { parseNftQr } from '../model/nft-qr'

const statusMessages: Record<CameraStatus, string> = {
  starting: 'Abrindo a câmera…',
  scanning: 'Aponte para o QR code de um NFT.',
  denied:
    'Sem permissão para usar a câmera. Libere o acesso nas configurações do navegador ou escolha uma foto do QR code.',
  'no-camera': 'Não encontramos uma câmera neste aparelho. Escolha uma foto do QR code.',
  insecure: 'A câmera só funciona em conexão segura (https). Escolha uma foto do QR code.',
  error: 'Não foi possível abrir a câmera. Escolha uma foto do QR code.',
}

interface QrScannerPanelProps {
  onClose: () => void
}

/**
 * Conteúdo do leitor. Montado só com o painel aberto: abrir liga a câmera, fechar desliga.
 * A foto do QR é a alternativa para quem não tem câmera ou negou a permissão.
 */
export function QrScannerPanel({ onClose }: QrScannerPanelProps) {
  const navigate = useNavigate()
  const fileInputId = useId()
  const [problem, setProblem] = useState<string | null>(null)
  const [readingFile, setReadingFile] = useState(false)

  function handleText(text: string) {
    const nftId = parseNftQr(text)
    if (!nftId) {
      setProblem('Este QR code não é de um NFT da Kurio. Tente outro.')
      return false
    }
    onClose()
    void navigate({ to: '/nft/$nftId', params: { nftId } })
    return true
  }

  const { videoRef, status } = useCameraScanner({ onResult: handleText })
  const cameraOn = status === 'starting' || status === 'scanning'

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setProblem(null)
    setReadingFile(true)
    try {
      const bitmap = await createImageBitmap(file)
      const text = await (await createQrDetector()).detect(bitmap)
      bitmap.close()
      if (text) handleText(text)
      else setProblem('Não encontramos um QR code nessa foto. Tente uma imagem mais nítida.')
    } catch {
      setProblem('Não foi possível ler essa imagem.')
    } finally {
      setReadingFile(false)
    }
  }

  return (
    <div className="flex flex-1 flex-col items-center gap-6 overflow-y-auto px-6 pt-10 pb-[calc(2rem+env(safe-area-inset-bottom))]">
      <div className="flex flex-col items-center gap-2 text-center">
        <SheetTitle className="text-lg font-bold">Ler QR code</SheetTitle>
        <SheetDescription className="text-sm text-text-secondary">
          Abra qualquer NFT da Kurio apontando a câmera para o QR code dele.
        </SheetDescription>
      </div>

      <div className="relative aspect-square w-full max-w-[320px] overflow-hidden rounded-[24px] bg-surface-card">
        {cameraOn && (
          <video
            ref={videoRef}
            muted
            playsInline
            aria-hidden="true"
            className="size-full object-cover"
          />
        )}
        {/* Moldura de mira */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-8 rounded-[18px] border-2 border-dashed border-primary/80"
        />
      </div>

      <p role="status" className="max-w-[320px] text-center text-sm leading-6 text-foreground">
        {readingFile ? 'Lendo a foto…' : statusMessages[status]}
      </p>

      {problem && (
        <p role="alert" className="max-w-[320px] text-center text-sm leading-6 text-destructive">
          {problem}
        </p>
      )}

      <div>
        <input
          id={fileInputId}
          type="file"
          accept="image/*"
          onChange={(event) => void handleFile(event)}
          className="peer sr-only"
        />
        <label
          htmlFor={fileInputId}
          className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-[10px] border border-primary px-4 text-sm font-medium text-text-accent transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring hover:bg-primary/10"
        >
          <ImageIcon aria-hidden="true" className="size-4" />
          Escolher foto do QR code
        </label>
      </div>
    </div>
  )
}
