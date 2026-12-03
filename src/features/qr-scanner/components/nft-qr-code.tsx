import { useMemo } from 'react'
import { encode } from 'uqr'

interface NftQrCodeProps {
  value: string
  label: string
  size?: number
  className?: string
}

/**
 * QR code em SVG (nítido em qualquer tela). Módulos escuros sobre fundo claro e margem própria:
 * é o que os leitores (inclusive a câmera nativa) leem com mais confiança.
 */
export function NftQrCode({ value, label, size = 112, className }: NftQrCodeProps) {
  const { path, modules } = useMemo(() => {
    const qr = encode(value, { ecc: 'M', border: 2 })
    let d = ''
    qr.data.forEach((row, y) =>
      row.forEach((dark, x) => {
        if (dark) d += `M${x} ${y}h1v1h-1z`
      }),
    )
    return { path: d, modules: qr.data.length }
  }, [value])

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${modules} ${modules}`}
      width={size}
      height={size}
      shapeRendering="crispEdges"
      className={className}
    >
      <rect width={modules} height={modules} fill="#f7f3ec" />
      <path d={path} fill="#140d0a" />
    </svg>
  )
}
