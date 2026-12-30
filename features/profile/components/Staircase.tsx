'use client'

import { useRef, type CSSProperties } from 'react'
import { useScrollProgress } from '@/components/landing/useScrollProgress'
import s from '@/components/account/account.module.css'

/** One 3D step for each part of the profile. Finished ones are green, the next one gold. */
export default function Staircase({ done, total }: { done: number; total: number }) {
  const box = useRef<HTMLDivElement>(null)
  useScrollProgress(box, (p) => box.current?.style.setProperty('--p', String(p)), { start: (h) => h, end: () => 0, calm: 0.5 })
  return (
    <div ref={box} className={s.stairs} role="img" aria-label={`${done} of ${total} steps finished`}>
      <div className={s.flight} style={{ '--n': total } as CSSProperties}>
        {Array.from({ length: total }, (_, i) => (
          <div key={i} className={s.stair} style={{ '--i': i } as CSSProperties} data-done={i < done || undefined} data-next={i === done || undefined}>
            <i />
            <i />
            <i />
            <i />
          </div>
        ))}
      </div>
    </div>
  )
}
