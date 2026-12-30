'use client'

import { useEffect, useRef, type CSSProperties, type PointerEvent } from 'react'
import Image from 'next/image'
import s from './landing.module.css'

const PHOTOS = ['rent', 'tariq', 'car', 'rachel', 'school', 'medical', 'lisa', 'park', 'shelter']
const STEP = 360 / PHOTOS.length
const DRIFT = -7 // degrees per second

/** Campaign photos in orbit around a shared center. Drifts on its own; drag, swipe or scroll to spin. */
export default function HeroOrbit() {
  const stage = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLDivElement>(null)
  const drag = useRef({ on: false, x: 0, velocity: DRIFT })
  const angle = useRef(-12)
  const repaint = useRef(() => {})

  useEffect(() => {
    const el = ring.current
    const box = stage.current
    if (!el || !box) return
    const shades = [...el.querySelectorAll<HTMLElement>('[data-shade]')]
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    let visible = true
    let last = 0
    let frame = 0
    let scrolled = window.scrollY

    const paint = () => {
      el.style.transform = `rotateY(${angle.current}deg)`
      // Photos dim as they travel to the far side, which is what sells the depth.
      shades.forEach((shade, i) => {
        const facing = Math.cos(((i * STEP + angle.current) * Math.PI) / 180)
        shade.style.opacity = String(((1 - facing) / 2) * 0.72)
      })
    }
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      const dt = Math.min(now - last, 50) / 1000
      last = now
      const d = drag.current
      const moved = window.scrollY - scrolled
      scrolled = window.scrollY
      if (!visible) return
      if (moved && !calm.matches) {
        const gone = Math.min(1, scrolled / (box.offsetTop + box.offsetHeight))
        box.style.setProperty('--tilt', `${-15 - gone * 38}deg`)
        angle.current -= moved * 0.11
        paint()
      }
      if (d.on) return
      const rest = calm.matches ? 0 : DRIFT
      d.velocity += (rest - d.velocity) * Math.min(1, dt * 1.6)
      if (Math.abs(d.velocity) < 0.05) return
      angle.current += d.velocity * dt
      paint()
    }

    repaint.current = paint
    paint()
    const seen = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting))
    seen.observe(box)
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      seen.disconnect()
    }
  }, [])

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { on: true, x: e.clientX, velocity: 0 }
  }
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d.on) return
    const delta = (e.clientX - d.x) * 0.32
    d.x = e.clientX
    d.velocity = Math.max(-160, Math.min(160, delta * 40))
    angle.current += delta
    repaint.current()
  }
  const onUp = () => {
    drag.current.on = false
  }

  return (
    <div
      ref={stage}
      className={s.orbit}
      role="img"
      aria-label="Photos of neighbors helping each other, turning slowly in a ring"
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      <div className={s.orbitScene}>
        <div className={s.orbitFloor} />
        <div ref={ring} className={s.orbitRing}>
          {PHOTOS.map((name, i) => (
            <div key={name} className={s.orbitCard} style={{ '--a': `${i * STEP}deg` } as CSSProperties}>
              <Image src={`/landing/${name}.webp`} alt="" width={420} height={540} loading="eager" draggable={false} />
              <span data-shade />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
