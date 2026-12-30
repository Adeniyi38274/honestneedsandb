'use client'

import type { CSSProperties, HTMLAttributes, PointerEvent } from 'react'

/**
 * A surface that stands up as it scrolls into view and leans toward the mouse.
 * For cards that open something. Don't wrap anything holding a menu or dialog:
 * a tilted parent traps their positioning.
 */
export default function Tilt({ max = 8, style, ...rest }: HTMLAttributes<HTMLDivElement> & { max?: number }) {
  const lean = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return
    const box = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--ry', `${((e.clientX - box.left) / box.width - 0.5) * max}deg`)
    e.currentTarget.style.setProperty('--rx', `${((e.clientY - box.top) / box.height - 0.5) * -max}deg`)
  }
  const settle = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.style.setProperty('--ry', '0deg')
    e.currentTarget.style.setProperty('--rx', '0deg')
  }
  return <div data-rise="" data-tilt="" onPointerMove={lean} onPointerLeave={settle} style={{ height: '100%', ...style } as CSSProperties} {...rest} />
}
