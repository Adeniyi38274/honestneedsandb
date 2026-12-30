'use client'

import { useRef, type CSSProperties } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useScrollProgress } from './useScrollProgress'
import s from './landing.module.css'

// Where each photo sits (percent of the screen from the center) on wide screens and phones, and how far back.
const PHOTOS = [
  { name: 'park', wide: [-46, -40], tall: [-32, -50], z: -350 },
  { name: 'medical', wide: [54, 42], tall: [34, 56], z: -650 },
  { name: 'rachel', wide: [66, -52], tall: [40, -64], z: -950 },
  { name: 'car', wide: [-66, 52], tall: [-38, 66], z: -1250 },
  { name: 'school', wide: [-88, -26], tall: [-36, -70], z: -1600 },
  { name: 'tariq', wide: [90, 20], tall: [36, 72], z: -1900 },
  { name: 'shelter', wide: [44, 78], tall: [-40, 68], z: -2150 },
  { name: 'lisa', wide: [-50, -78], tall: [40, -68], z: -2350 },
]
const TRAVEL = 1420

/** Scrolling carries you through the photos toward one question. */
export default function Closing() {
  const track = useRef<HTMLElement>(null)
  useScrollProgress(
    track,
    (p) =>
      track.current?.querySelectorAll<HTMLElement>('[data-depth]').forEach((el) => {
        const z = Number(el.dataset.depth) + p * TRAVEL
        const arriving = Math.min(1, Math.max(0, (z + 2000) / 500))
        const leaving = Math.min(1, Math.max(0, (520 - z) / 260))
        el.style.setProperty('--z', `${z.toFixed(1)}px`)
        el.style.opacity = String(Math.min(arriving, leaving))
      }),
    { start: () => 0, end: (h) => h, calm: 0.8 }
  )

  return (
    <section ref={track} className={s.closing} aria-labelledby="closing-title">
      <div className={s.closingPin}>
        <div className={s.closingScene} aria-hidden>
          {PHOTOS.map((p) => (
            <Image
              key={p.name}
              src={`/landing/${p.name}.webp`}
              alt=""
              width={520}
              height={400}
              data-depth={p.z}
              style={
                { '--wx': `${p.wide[0]}vw`, '--wy': `${p.wide[1]}svh`, '--tx': `${p.tall[0]}vw`, '--ty': `${p.tall[1]}svh` } as CSSProperties
              }
            />
          ))}
        </div>
        <div className={s.closingText}>
          <h2 id="closing-title" className={s.h2}>
            Someone near you is ready to help
          </h2>
          <div className={s.btnRow}>
            <Link href="/campaigns/new" className={`${s.btn} ${s.btnGold}`}>
              Start a campaign
            </Link>
            <Link href="/campaigns" className={`${s.btn} ${s.btnGreen}`}>
              Help someone
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
