import {
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type MouseEvent,
  type PointerEvent,
} from 'react'
import { usePrefersReducedMotion } from './use-prefers-reduced-motion'

interface UseCarouselOptions {
  count: number
  /** Tempo de cada slide na rotação automática */
  intervalMs?: number
  /** false = só troca manual (ex.: galeria do detalhe) */
  autoplay?: boolean
}

/** Distância mínima (px) para um arraste contar como troca de slide */
const SWIPE_THRESHOLD = 40

/**
 * Carrossel automático e manual (WCAG 2.2.2):
 * - gira sozinho, mas pausa com o mouse em cima ou com o foco dentro dele;
 * - tem pausa explícita controlada pelo usuário;
 * - não gira sozinho para quem pediu menos movimento no sistema;
 * - aceita troca manual (indicadores e arraste no touch).
 */
export function useCarousel({ count, intervalMs = 6000, autoplay = true }: UseCarouselOptions) {
  const reducedMotion = usePrefersReducedMotion()
  const [rawIndex, setIndex] = useState(0)
  const [pausedByUser, setPausedByUser] = useState(false)
  const [hovering, setHovering] = useState(false)
  const [focusWithin, setFocusWithin] = useState(false)

  const index = count > 0 ? rawIndex % count : 0
  const canAutoplay = autoplay && count > 1 && !reducedMotion
  const isPlaying = canAutoplay && !pausedByUser && !hovering && !focusWithin

  // O timer recomeça a cada troca (automática ou manual): o slide escolhido fica o tempo todo na tela
  useEffect(() => {
    if (!isPlaying) return
    const timer = window.setTimeout(() => setIndex((current) => (current + 1) % count), intervalMs)
    return () => window.clearTimeout(timer)
  }, [isPlaying, index, count, intervalMs])

  function goTo(next: number) {
    if (count === 0) return
    setIndex(((next % count) + count) % count)
  }

  const swipeStart = useRef<number | null>(null)
  const swiped = useRef(false)

  const regionProps = {
    onPointerEnter: (event: PointerEvent<HTMLElement>) => {
      if (event.pointerType === 'mouse') setHovering(true)
    },
    onPointerLeave: (event: PointerEvent<HTMLElement>) => {
      if (event.pointerType === 'mouse') setHovering(false)
    },
    onFocus: () => setFocusWithin(true),
    onBlur: (event: FocusEvent<HTMLElement>) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setFocusWithin(false)
    },
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      swiped.current = false
      swipeStart.current = event.pointerType === 'mouse' ? null : event.clientX
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => {
      const start = swipeStart.current
      swipeStart.current = null
      if (start === null) return
      const delta = event.clientX - start
      if (Math.abs(delta) < SWIPE_THRESHOLD) return
      swiped.current = true
      goTo(delta < 0 ? index + 1 : index - 1)
    },
    onPointerCancel: () => {
      swipeStart.current = null
    },
    // Um arraste não deve abrir o link do slide que estava embaixo do dedo
    onClickCapture: (event: MouseEvent<HTMLElement>) => {
      if (!swiped.current) return
      swiped.current = false
      event.preventDefault()
      event.stopPropagation()
    },
  }

  return {
    index,
    goTo,
    next: () => goTo(index + 1),
    previous: () => goTo(index - 1),
    canAutoplay,
    isPlaying,
    pausedByUser,
    togglePause: () => setPausedByUser((paused) => !paused),
    regionProps,
  }
}
