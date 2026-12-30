'use client'

import { useRef, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import s from './create.module.css'

/**
 * A three-sided column, like the ones that carry street posters. Each side is
 * one part of the campaign and it turns to the side being worked on. Drag to
 * look around it.
 */
export default function Column({ side, sides, spin }: { side: number; sides: [ReactNode, ReactNode, ReactNode]; spin?: boolean }) {
  const box = useRef<HTMLDivElement>(null)
  const from = useRef<number | null>(null)

  const move = (e: PointerEvent) => {
    if (from.current === null) return
    box.current?.style.setProperty('--drag', `${(e.clientX - from.current) * 0.6}deg`)
  }
  const drop = () => {
    from.current = null
    box.current?.removeAttribute('data-held')
    box.current?.style.setProperty('--drag', '0deg')
  }
  return (
    <div
      ref={box}
      className={s.column}
      data-spin={spin || undefined}
      style={{ '--side': side } as CSSProperties}
      onPointerDown={(e) => {
        from.current = e.clientX
        e.currentTarget.setPointerCapture(e.pointerId)
        e.currentTarget.setAttribute('data-held', '')
      }}
      onPointerMove={move}
      onPointerUp={drop}
      onPointerCancel={drop}
      aria-hidden="true"
    >
      <div>
        {sides.map((x, i) => (
          <section key={i}>{x}</section>
        ))}
        <i />
      </div>
    </div>
  )
}
