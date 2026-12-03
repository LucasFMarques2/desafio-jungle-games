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
  intervalMs?: number
  autoplay?: boolean
}

const SWIPE_THRESHOLD = 40

export function useCarousel({ count, intervalMs = 6000, autoplay = true }: UseCarouselOptions) {
  const reducedMotion = usePrefersReducedMotion()
  const [rawIndex, setIndex] = useState(0)
  const [pausedByUser, setPausedByUser] = useState(false)
  const [hovering, setHovering] = useState(false)
  const [focusWithin, setFocusWithin] = useState(false)

  const index = count > 0 ? rawIndex % count : 0
  const canAutoplay = autoplay && count > 1 && !reducedMotion
  const isPlaying = canAutoplay && !pausedByUser && !hovering && !focusWithin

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
