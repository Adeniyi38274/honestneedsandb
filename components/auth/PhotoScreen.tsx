'use client'

import { useEffect, useState, type CSSProperties, type PointerEvent } from 'react'
import Image from 'next/image'
import s from './auth.module.css'

const PHOTOS = ['shelter', 'school', 'park', 'medical']
const SHUT = 74
const WIDE = 20

/** Panels hinged edge to edge: each one hangs from the one before, so they fold as one piece. */
function Panel({ n }: { n: number }) {
  return (
    <div className={s.panel}>
      <Image src={`/landing/${PHOTOS[n]}.webp`} alt="" width={420} height={540} loading="eager" draggable={false} />
      {n + 1 < PHOTOS.length && <Panel n={n + 1} />}
    </div>
  )
}

/** `open` runs from 0, folded shut, to 1, standing wide. */
export default function PhotoScreen({ open }: { open: number }) {
  // Starts shut on every visit, then opens to where the form is.
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setReady(true), 120)
    return () => clearTimeout(t)
  }, [])

  const fold = ready ? SHUT - (SHUT - WIDE) * (0.34 + 0.66 * Math.max(0, Math.min(1, open))) : SHUT
  const across = PHOTOS.length * Math.cos((fold * Math.PI) / 180)
  const lean = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return
    const box = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--turn', `${((e.clientX - box.left) / box.width - 0.5) * 16}deg`)
  }

  return (
    <div className={s.screen} onPointerMove={lean} style={{ '--fold': `${fold}deg`, '--across': across, '--shade': Math.sin((fold * Math.PI) / 180) } as CSSProperties}>
      <div className={s.stand}>
        <div className={s.hinge}>
          <Panel n={0} />
        </div>
        <div className={s.floor} />
      </div>
    </div>
  )
}
