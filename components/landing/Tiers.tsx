'use client'

import { useState } from 'react'
import Link from 'next/link'
import s from './landing.module.css'

const TIERS = [
  { id: 'silver_sponsor_org', name: 'Silver', price: '$5,000', term: '1-year marketing partnership', perks: ['Social media recognition', 'Logo on the platform', 'Press mention'], metal: s.silver },
  { id: 'gold_sponsor_org', name: 'Gold', price: '$10,000', term: '3-year marketing partnership', perks: ['Everything in Silver', 'Homepage banner', 'VIP partnership call'], metal: s.goldMetal },
  { id: 'platinum_national', name: 'Platinum', price: '$20,000', term: '7-year national partnership', perks: ['Everything in Gold', 'Permanent homepage banner', 'Press and media features'], metal: s.platinum },
]

/** Three metal plaques. On a phone they sit in a wallet and the tapped one comes forward. */
export default function Tiers() {
  const [open, setOpen] = useState(1)
  return (
    <div className={s.tiers}>
      {TIERS.map((t, i) => (
        <article key={t.id} className={`${s.tier} ${t.metal}`} data-open={i === open}>
          <h3>{t.name}</h3>
          <strong>{t.price}</strong>
          <button type="button" aria-expanded={i === open} aria-label={`Show ${t.name} details`} onClick={() => setOpen(i)} />
          <div className={s.tierMore}>
            <div>
              <p>{t.term}</p>
              <ul>
                {t.perks.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
              <Link href={`/sponsorships/checkout/${t.id}`} aria-label={`Become a ${t.name} sponsor`}>
                Become a sponsor
              </Link>
            </div>
          </div>
        </article>
      ))}
    </div>
  )
}
