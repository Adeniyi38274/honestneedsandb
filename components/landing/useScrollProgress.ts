'use client'

import { useEffect, useRef, type RefObject } from 'react'

type Options = {
  /** Progress is 0 when the element's top reaches this line (px from the top of the screen). */
  start: (screen: number) => number
  /** Progress is 1 when the element's bottom reaches this line. */
  end: (screen: number) => number
  /** Value to hold when the visitor prefers reduced motion. */
  calm: number
}

/** Reports how far an element has travelled through the screen, from 0 to 1, without re-rendering. */
export function useScrollProgress(ref: RefObject<HTMLElement | null>, onProgress: (p: number) => void, options: Options) {
  const latest = useRef({ onProgress, options })
  useEffect(() => {
    latest.current = { onProgress, options }
  })

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let last = -1

    const measure = () => {
      frame = 0
      const { onProgress: report, options: o } = latest.current
      let p = o.calm
      if (!calm.matches) {
        const box = el.getBoundingClientRect()
        const from = o.start(window.innerHeight)
        const distance = box.height + from - o.end(window.innerHeight)
        p = distance > 0 ? Math.max(0, Math.min(1, (from - box.top) / distance)) : 1
      }
      if (p === last) return
      last = p
      report(p)
    }
    const queue = () => {
      frame ||= requestAnimationFrame(measure)
    }

    measure()
    window.addEventListener('scroll', queue, { passive: true })
    window.addEventListener('resize', queue)
    calm.addEventListener('change', queue)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', queue)
      window.removeEventListener('resize', queue)
      calm.removeEventListener('change', queue)
    }
  }, [ref])
}
