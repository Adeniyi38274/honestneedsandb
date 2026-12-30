'use client'

import { useRef, type CSSProperties } from 'react'
import Link from 'next/link'
import { useScrollProgress } from '@/components/landing/useScrollProgress'
import { cents, plural, type Mine } from './data'
import s from './studio.module.css'

/**
 * Each campaign is a clear block that fills up as it nears its goal. All
 * blocks are the same height, so the fill lines can be compared. The ground
 * turns a little as the page scrolls.
 */
export default function Towers({ campaigns }: { campaigns: Mine[] }) {
  const box = useRef<HTMLDivElement>(null)
  useScrollProgress(box, (p) => box.current?.style.setProperty('--p', p.toFixed(3)), { start: (h) => h, end: () => 0, calm: 0.4 })
  return (
    <div ref={box} className={s.towers} style={{ '--n': campaigns.length } as CSSProperties}>
      <ul>
        {campaigns.map((c, i) => {
          const part = c.goal ? c.raised / c.goal : c.shareGoal ? c.shares / c.shareGoal : 0
          const full = Math.min(1, part)
          return (
            <li key={c.id} style={{ '--i': i, '--fill': full } as CSSProperties} data-done={part >= 1 || undefined}>
              <Link href={`/campaigns/${c.id}/analytics`}>
                <span className={s.tower} aria-hidden="true">
                  <i />
                  <i />
                  <i />
                  <b />
                  <b />
                  <b />
                </span>
                <span className={s.towerName}>
                  <strong>{Math.round(part * 100)}%</strong>
                  <span>{c.title}</span>
                  <small>{c.goal ? `${cents(c.raised)} of ${cents(c.goal)}` : c.shareGoal ? `${c.shares} of ${plural(c.shareGoal, 'share')}` : 'No goal set'}</small>
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
