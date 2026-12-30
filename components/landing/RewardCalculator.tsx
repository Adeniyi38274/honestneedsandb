'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import s from './landing.module.css'

const PER_SHARE = 5
const TILES = 100 // rewarded shares at the $500 maximum

const usd = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' })

/** Every raised tile is one rewarded share, so the field is the answer rather than decoration. */
export default function RewardCalculator() {
  const [budget, setBudget] = useState(200)
  const [raised, setRaised] = useState(false)
  const field = useRef<HTMLDivElement>(null)
  const shares = Math.floor(budget / PER_SHARE)

  useEffect(() => {
    if (!field.current) return
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        setRaised(true)
        seen.disconnect()
      },
      { threshold: 0.5 }
    )
    seen.observe(field.current)
    return () => seen.disconnect()
  }, [])

  return (
    <div className={s.calc}>
      <div ref={field} className={s.fieldStage} aria-hidden>
        <div className={s.field}>
          {Array.from({ length: TILES }, (_, i) => (
            <i key={i} data-on={raised && i < shares} style={{ '--n': i % 10 } as CSSProperties} />
          ))}
        </div>
      </div>
      <div className={s.calcPanel}>
        <label htmlFor="share-budget">
          Share budget <output>${budget}</output>
        </label>
        <input
          id="share-budget"
          type="range"
          min={20}
          max={500}
          step={10}
          value={budget}
          onChange={(e) => setBudget(Number(e.target.value))}
        />
        <p className={s.calcResult} aria-live="polite">
          <strong>{shares}</strong> rewarded {shares === 1 ? 'share' : 'shares'}
        </p>
        <dl>
          <div>
            <dt>Honest Need fee</dt>
            <dd>None</dd>
          </div>
          <div>
            <dt>Goes to sharers</dt>
            <dd>{usd(budget)}</dd>
          </div>
          <div>
            <dt>Example reward</dt>
            <dd>{usd(PER_SHARE)}</dd>
          </div>
        </dl>
      </div>
    </div>
  )
}
