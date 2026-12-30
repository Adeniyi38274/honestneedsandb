'use client'

import { useRef, useState } from 'react'
import { useScrollProgress } from './useScrollProgress'
import s from './landing.module.css'

const CHECKS = [
  { row: 'To', value: 'Dana Whitfield', title: 'The name', text: 'It should belong to the person or family in the campaign.' },
  { row: 'Handle', value: '@dana-whitfield', title: 'The handle', text: 'Copy it from the campaign page. One wrong letter can reach a stranger.' },
  { row: 'Note', value: 'Alternator for the work van', title: 'The note', text: 'Name the campaign, so they know what your gift is for.' },
  { row: 'Amount', value: '$25.00', title: 'The amount', text: 'Read it once more before you press send.' },
]

/** An example payment that turns to face each check as you reach it. */
export default function SafeGiving() {
  const [active, setActive] = useState(0)
  const list = useRef<HTMLOListElement>(null)
  const line = (screen: number) => screen * 0.68
  useScrollProgress(list, (p) => setActive(Math.min(CHECKS.length - 1, Math.floor(p * CHECKS.length))), {
    start: line,
    end: line,
    calm: 0,
  })

  return (
    <div className={s.safe}>
      <div className={s.slipStage}>
        <div className={s.slip} data-step={active} role="img" aria-label="Example payment with its name, handle, note and amount">
          <p>Example payment</p>
          <dl>
            {CHECKS.map((c, i) => (
              <div key={c.row} data-on={i === active}>
                <dt>{c.row}</dt>
                <dd>{c.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <ol ref={list}>
        {CHECKS.map((c, i) => (
          <li key={c.title}>
            <button type="button" aria-pressed={i === active} onClick={() => setActive(i)} onPointerEnter={() => setActive(i)}>
              <strong>{c.title}</strong>
              <span>{c.text}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  )
}
