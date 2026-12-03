import { useEffect, useRef, useState } from 'react'
import { createQrDetector } from '../lib/qr-detector'

export type CameraStatus = 'starting' | 'scanning' | 'denied' | 'no-camera' | 'insecure' | 'error'

/** Intervalo entre leituras: rápido para parecer instantâneo, sem esquentar o celular */
const SCAN_INTERVAL_MS = 250

function initialStatus(): CameraStatus {
  // A câmera só existe em contexto seguro (https ou localhost)
  if (!window.isSecureContext) return 'insecure'
  if (!navigator.mediaDevices?.getUserMedia) return 'no-camera'
  return 'starting'
}

interface UseCameraScannerOptions {
  /** Recebe cada texto lido. Retorne true para parar de ler (QR aceito). */
  onResult: (text: string) => boolean
}

/**
 * Abre a câmera traseira e lê QR codes do vídeo até um ser aceito.
 * A câmera é desligada ao sair (desmontar o componente), inclusive no meio da abertura.
 */
export function useCameraScanner({ onResult }: UseCameraScannerOptions) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [status, setStatus] = useState<CameraStatus>(initialStatus)
  const startStatus = useRef(status)
  const onResultRef = useRef(onResult)

  useEffect(() => {
    onResultRef.current = onResult
  })

  useEffect(() => {
    if (startStatus.current !== 'starting') return
    let cancelled = false
    let stream: MediaStream | null = null
    let timer = 0

    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        })
      } catch (error) {
        if (cancelled) return
        const name = error instanceof DOMException ? error.name : ''
        if (name === 'NotAllowedError' || name === 'SecurityError') setStatus('denied')
        else if (name === 'NotFoundError' || name === 'OverconstrainedError') setStatus('no-camera')
        else setStatus('error')
        return
      }

      const video = videoRef.current
      if (cancelled || !video) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }

      video.srcObject = stream
      await video.play().catch(() => undefined)
      if (cancelled) return
      setStatus('scanning')

      const detector = await createQrDetector()
      const scan = async () => {
        if (cancelled) return
        const text = await detector.detect(video).catch(() => null)
        if (cancelled) return
        if (text && onResultRef.current(text)) return
        timer = window.setTimeout(() => void scan(), SCAN_INTERVAL_MS)
      }
      void scan()
    }

    void start()

    return () => {
      cancelled = true
      window.clearTimeout(timer)
      stream?.getTracks().forEach((track) => track.stop())
    }
  }, [])

  return { videoRef, status }
}
