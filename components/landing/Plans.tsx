'use client'

import { useState } from 'react'
import Link from 'next/link'
import { PLANS } from '@/utils/plans'
import s from './landing.module.css'

const FACES = [
  { ...PLANS.free, key: 'free', cta: 'Start for free', look: s.planFree, button: s.btnGold },
  { ...PLANS.standard, key: 'standard', cta: 'Get more reach', look: s.planStandard, button: s.btnGreen },
]

/** Side by side on wide screens; two faces of one card on a phone. */
export default function Plans() {
  const [side, setSide] = useState(0)
  return (
    <div className={s.plansWrap}>
      <div className={s.planSwitch} role="group" aria-label="Choose a plan to view" data-side={side}>
        {FACES.map((p, i) => (
          <button key={p.name} type="button" aria-pressed={i === side} onClick={() => setSide(i)}>
            {p.name} ${p.price}
          </button>
        ))}
      </div>
      <div className={s.plans} data-side={side}>
        {FACES.map((p) => (
          <article key={p.name} className={p.look}>
            <h3>{p.name} campaign</h3>
            <strong>${p.price}</strong>
            <p>{p.text}</p>
            <ul>
              {p.perks.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            <Link href={`/campaigns/new?plan=${p.key}`} className={`${s.btn} ${p.button}`}>
              {p.cta}
            </Link>
          </article>
        ))}
      </div>
    </div>
  )
}
