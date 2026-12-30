'use client'

import { useState, type ReactNode } from 'react'
import { normalizeImageUrl } from '@/utils/imageUtils'

/** A picture, or what to show when there isn't one or it won't load. */
export default function Pic({ src, children = null }: { src?: string | null; children?: ReactNode }) {
  const [broken, setBroken] = useState('')
  if (!src || broken === src) return <>{children}</>
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={normalizeImageUrl(src) || src} alt="" onError={() => setBroken(src)} />
}
