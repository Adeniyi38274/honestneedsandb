'use client'

import { useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import { useScrollProgress } from './useScrollProgress'
import s from './landing.module.css'

const HEADER = 68
const YAW = [-17, 13, -12] // which way the camera faces on each step
const clamp = (n: number) => Math.max(0, Math.min(1, n))
const ease = (n: number) => n * n * (3 - 2 * n)

/** Rests on a step, then moves: 0 to 2, with a pause around every whole number. */
const climb = (p: number) => {
  const t = clamp(p) * 2
  const from = Math.min(1, Math.floor(t))
  return from + ease(clamp((t - from - 0.2) / 0.6))
}

/**
 * The three steps as a real staircase, for phones. Scrolling climbs it: the
 * camera rises and swings round, and what each step makes stands up as you
 * arrive. Drag sideways to look around.
 */
export default function StepClimb({ steps }: { steps: { title: string; text: string; climb: ReactNode }[] }) {
  const track = useRef<HTMLDivElement>(null)
  const world = useRef<HTMLDivElement>(null)
  const from = useRef<number | null>(null)
  const [now, setNow] = useState(0)

  useScrollProgress(
    track,
    () => {
      const box = track.current?.getBoundingClientRect()
      const w = world.current
      if (!box?.height || !w) return
      const screen = window.innerHeight
      const t = climb((HEADER - box.top) / (box.height - (screen - HEADER)))
      const i = Math.min(1, Math.floor(t))
      w.style.setProperty('--t', t.toFixed(4))
      w.style.setProperty('--yaw', `${(YAW[i] + (YAW[i + 1] - YAW[i]) * (t - i)).toFixed(2)}deg`)
      // The first picture stands up while the stairs are still coming into view.
      w.style.setProperty('--in', clamp((screen * 0.72 - box.top) / (screen * 0.5)).toFixed(3))
      setNow(Math.round(t))
    },
    { start: (h) => h, end: () => 0, calm: 0 }
  )

  const goTo = (i: number) => {
    const el = track.current
    if (!el) return
    const top = el.getBoundingClientRect().top + window.scrollY - HEADER
    window.scrollTo({ top: top + ((el.offsetHeight - (window.innerHeight - HEADER)) * i) / 2, behavior: 'smooth' })
  }

  const move = (e: PointerEvent) => {
    if (from.current === null) return
    const turn = Math.max(-30, Math.min(30, (e.clientX - from.current) * 0.25))
    world.current?.style.setProperty('--look', `${turn}deg`)
  }
  const drop = () => {
    from.current = null
    world.current?.removeAttribute('data-held')
    world.current?.style.setProperty('--look', '0deg')
  }

  return (
    <div ref={track} className={s.climb}>
      <div className={s.climbPin}>
        <div
          className={s.climbStage}
          aria-hidden
          onPointerDown={(e) => {
            from.current = e.clientX
            world.current?.setAttribute('data-held', '')
          }}
          onPointerMove={move}
          onPointerUp={drop}
          onPointerCancel={drop}
          onPointerLeave={drop}
        >
          <div ref={world} className={s.stairs}>
            {steps.map((x, i) => (
              <div key={x.title} className={s.stair} style={{ '--i': i } as CSSProperties}>
                <i data-face="top" />
                <i data-face="left" />
                <i data-face="right" />
                <i data-face="front">{i + 1}</i>
                <div className={s.stairArt}>{x.climb}</div>
              </div>
            ))}
          </div>
        </div>

        <div className={s.climbWords}>
          <div className={s.climbDots}>
            {steps.map((x, i) => (
              <button key={x.title} type="button" aria-label={`Step ${i + 1}: ${x.title}`} aria-current={i === now ? 'step' : undefined} data-done={i <= now || undefined} onClick={() => goTo(i)} />
            ))}
          </div>
          <ol>
            {steps.map((x, i) => (
              <li key={x.title} data-at={i === now ? 'here' : i < now ? 'below' : 'above'}>
                <h3>{x.title}</h3>
                <p>{x.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  )
}
