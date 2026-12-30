'use client'

import { useEffect, useState } from 'react'

/** True while someone scrolls down the page; false again on the way up and at either end. */
export function useTucked() {
  const [tucked, setTucked] = useState(false)

  useEffect(() => {
    let last = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      const atEnd = y + window.innerHeight > document.documentElement.scrollHeight - 80
      if (Math.abs(y - last) < 8) return
      setTucked(y > last && y > 160 && !atEnd)
      last = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return tucked
}
