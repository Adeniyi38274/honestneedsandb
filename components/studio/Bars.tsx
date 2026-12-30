'use client'

import { useState, type CSSProperties } from 'react'
import s from './studio.module.css'

export interface Bar {
  /** Short name under the bar. */
  label: string
  /** Name in the readout and the table. */
  full: string
  value: number
  /** Drawn hollow, for days that haven't happened yet. */
  guess?: boolean
}

const nice = (top: number) => {
  if (top <= 0) return 1
  const step = 10 ** Math.floor(Math.log10(top))
  return [1, 2, 2.5, 5, 10].map((m) => m * step).find((m) => m >= top) ?? top
}

/** Bars over time. They stand up as they scroll in; touch or point at one to read it. */
export default function Bars({ bars, name, format, empty, unit = 'day' }: { bars: Bar[]; name: string; format: (n: number) => string; empty: string; unit?: 'day' | 'month' }) {
  const [at, setAt] = useState<number | null>(null)
  const most = Math.max(0, ...bars.map((b) => b.value))
  if (most === 0) return <p className={s.none}>{empty}</p>
  const top = nice(most)
  const every = Math.ceil(bars.length / 6)
  const best = bars.findIndex((b) => b.value === most)
  const on = at ?? best
  const read = bars[on]

  return (
    <figure className={s.chart}>
      <figcaption aria-live="polite">
        <strong>{format(read.value)}</strong> {read.full}
        {at === null && `, the best ${unit}`}
        {read.guess && ' (an estimate)'}
      </figcaption>
      <div className={s.plot} onPointerLeave={() => setAt(null)}>
        <span className={s.scale} aria-hidden="true">
          <i>{format(top)}</i>
          <i>{format(top / 2)}</i>
          <i>{format(0)}</i>
        </span>
        <div className={s.bars} role="group" aria-label={name}>
          {bars.map((b, i) => (
            <button
              key={b.full}
              type="button"
              tabIndex={i === on ? 0 : -1}
              aria-label={`${b.full}: ${format(b.value)}`}
              data-on={i === on || undefined}
              data-guess={b.guess || undefined}
              onPointerEnter={() => setAt(i)}
              onFocus={() => setAt(i)}
              onClick={() => setAt(i)}
              onKeyDown={(e) => {
                const to = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : -1
                ;(e.currentTarget.parentElement?.children[to] as HTMLElement | undefined)?.focus()
              }}
              style={{ '--h': b.value / top, '--i': i / bars.length } as CSSProperties}
            >
              {b.value > 0 && <i />}
              {i % every === 0 && <small>{b.label}</small>}
            </button>
          ))}
        </div>
      </div>
      <details className={s.table}>
        <summary>See the numbers</summary>
        <div>
          <table>
            <tbody>
              {bars.map((b) => (
                <tr key={b.full}>
                  <th scope="row">
                    {b.full}
                    {b.guess && ' (estimate)'}
                  </th>
                  <td>{format(b.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  )
}

/** A few named amounts, longest first, each with its number written out. */
export function Lengths({ rows, format }: { rows: { name: string; value: number; note?: string }[]; format: (n: number) => string }) {
  const most = Math.max(1, ...rows.map((r) => r.value))
  return (
    <ul className={s.lengths}>
      {rows.map((r) => (
        <li key={r.name} data-rise="">
          <p>
            <span>{r.name}</span>
            <strong>{format(r.value)}</strong>
          </p>
          <i style={{ '--w': r.value / most } as CSSProperties} />
          {r.note && <small>{r.note}</small>}
        </li>
      ))}
    </ul>
  )
}
