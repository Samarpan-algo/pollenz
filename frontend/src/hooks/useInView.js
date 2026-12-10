import { useEffect, useRef, useState, useSyncExternalStore } from 'react'

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

/** True when the visitor asked the OS to reduce motion. Updates live if the setting changes. */
export function usePrefersReducedMotion() {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia(REDUCED_MOTION)
      query.addEventListener('change', onChange)
      return () => query.removeEventListener('change', onChange)
    },
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false,
  )
}

/** Animations run only where they can finish: an IntersectionObserver exists and motion is welcome. */
function canAnimate() {
  return typeof window !== 'undefined' && 'IntersectionObserver' in window && !window.matchMedia(REDUCED_MOTION).matches
}

/**
 * The one scroll trigger for landing page animations. Returns [ref, inView]: attach `ref` to the
 * element to watch; `inView` turns true once it scrolls into view and then stays true (play once).
 *
 * `inView` starts as true when the animation cannot run (no IntersectionObserver, or reduced motion),
 * so components render their finished, fully visible state and never wait for an event.
 */
export function useInView({ threshold = 0.3 } = {}) {
  const ref = useRef(null)
  const [inView, setInView] = useState(() => !canAnimate())

  useEffect(() => {
    if (inView || !ref.current) return undefined
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true)
          observer.disconnect()
        }
      },
      { threshold },
    )
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [inView, threshold])

  return [ref, inView]
}
