/**
 * Leitura de QR code com o detector nativo do navegador (BarcodeDetector) quando existe,
 * e jsQR como alternativa (Safari/iOS e Firefox não têm o nativo). O jsQR só é baixado
 * se precisar, então não pesa no carregamento do app.
 */
export type QrSource = HTMLVideoElement | ImageBitmap

export interface QrDetector {
  detect: (source: QrSource) => Promise<string | null>
}

interface NativeBarcodeDetector {
  detect: (source: QrSource) => Promise<Array<{ rawValue: string }>>
}

interface NativeBarcodeDetectorConstructor {
  new (options: { formats: string[] }): NativeBarcodeDetector
  getSupportedFormats: () => Promise<string[]>
}

/** Lado maior da imagem enviada ao jsQR: suficiente para ler e leve para rodar várias vezes por segundo */
const MAX_DECODE_SIZE = 720

async function createNativeDetector(): Promise<QrDetector | null> {
  const Native = (globalThis as { BarcodeDetector?: NativeBarcodeDetectorConstructor })
    .BarcodeDetector
  if (!Native) return null
  try {
    const formats = await Native.getSupportedFormats()
    if (!formats.includes('qr_code')) return null
    const detector = new Native({ formats: ['qr_code'] })
    return {
      detect: async (source) => (await detector.detect(source))[0]?.rawValue ?? null,
    }
  } catch {
    return null
  }
}

function sizeOf(source: QrSource) {
  return source instanceof HTMLVideoElement
    ? { width: source.videoWidth, height: source.videoHeight }
    : { width: source.width, height: source.height }
}

async function createJsQrDetector(): Promise<QrDetector> {
  const { default: jsQR } = await import('jsqr')
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d', { willReadFrequently: true })

  return {
    detect: async (source) => {
      const { width, height } = sizeOf(source)
      if (!context || width === 0 || height === 0) return null
      const scale = Math.min(1, MAX_DECODE_SIZE / Math.max(width, height))
      canvas.width = Math.round(width * scale)
      canvas.height = Math.round(height * scale)
      context.drawImage(source, 0, 0, canvas.width, canvas.height)
      const image = context.getImageData(0, 0, canvas.width, canvas.height)
      return (
        jsQR(image.data, image.width, image.height, { inversionAttempts: 'attemptBoth' })?.data ??
        null
      )
    },
  }
}

export async function createQrDetector(): Promise<QrDetector> {
  return (await createNativeDetector()) ?? createJsQrDetector()
}
