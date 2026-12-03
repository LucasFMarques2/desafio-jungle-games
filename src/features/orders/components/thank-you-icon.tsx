import type { SVGProps } from 'react'

/** Envelope aberto com o cartão "THANK YOU" (desenho próprio no traço do Figma). */
export function ThankYouIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M10 28 32 12l22 16v26a2 2 0 0 1-2 2H12a2 2 0 0 1-2-2V28Z" />
      <path d="M17 33V8h30v25" />
      <path d="m10 28 22 16 22-16M10 56l17-15M54 56 37 41" />
      <text
        x="32"
        y="19"
        textAnchor="middle"
        fontSize="7"
        fontWeight="700"
        fill="currentColor"
        stroke="none"
        fontFamily="inherit"
      >
        THANK
      </text>
      <text
        x="32"
        y="27"
        textAnchor="middle"
        fontSize="7"
        fontWeight="700"
        fill="currentColor"
        stroke="none"
        fontFamily="inherit"
      >
        YOU
      </text>
    </svg>
  )
}
