import Lenis from 'lenis'
import { updateScroll } from '../state/scroll'

let lenis: Lenis | null = null

/** Starts the smooth-scroll engine and keeps the shared scroll record fresh. */
export function startSmoothScroll() {
  if (lenis) return lenis
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  if (prefersReduced) {
    const onScroll = () => updateScroll(window.scrollY)
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return null
  }

  lenis = new Lenis({
    duration: 1.05,
    smoothWheel: true,
    wheelMultiplier: 1,
    touchMultiplier: 1.4,
  })

  lenis.on('scroll', (e: { scroll: number }) => updateScroll(e.scroll))
  updateScroll(window.scrollY)

  // exposed so the scene can be driven from the console during development
  ;(window as unknown as { __lenis?: Lenis }).__lenis = lenis

  const raf = (time: number) => {
    lenis?.raf(time)
    requestAnimationFrame(raf)
  }
  requestAnimationFrame(raf)
  return lenis
}

export function stopSmoothScroll() {
  lenis?.destroy()
  lenis = null
}

export function scrollToId(id: string, offset = 0) {
  const el = document.getElementById(id)
  if (!el) return
  if (lenis) {
    lenis.scrollTo(el, { offset, duration: 1.2 })
  } else {
    const top = el.getBoundingClientRect().top + window.scrollY + offset
    window.scrollTo({ top, behavior: 'smooth' })
  }
}

/** Scroll to an absolute point in the page. */
export function scrollToY(y: number, duration = 1.2) {
  if (lenis) lenis.scrollTo(y, { duration })
  else window.scrollTo({ top: y, behavior: 'smooth' })
}
