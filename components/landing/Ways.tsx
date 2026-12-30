'use client'

import { useState } from 'react'
import Image from 'next/image'
import s from './landing.module.css'

const WAYS = [
  { title: 'Money', photo: 'rachel', text: 'Medical bills, rent, or the first costs of a small business.' },
  { title: 'Helping hands', photo: 'car', text: 'Moving, home repairs, yard work, childcare and elder care.' },
  { title: 'Customers', photo: 'tariq', text: 'Referrals, visibility, and a loyal regular for a local business.' },
  { title: 'Prayer', photo: 'lisa', text: 'Hope and encouragement for someone in a difficult season.' },
]

/** Panels that open: on hover side by side, on tap when stacked on a phone. */
export default function Ways() {
  const [open, setOpen] = useState(0)
  return (
    <ul className={s.ways}>
      {WAYS.map((w, i) => (
        <li key={w.title} data-open={i === open}>
          <Image src={`/landing/${w.photo}.webp`} alt="" width={1000} height={760} />
          <div>
            <h3>{w.title}</h3>
            <p>{w.text}</p>
          </div>
          <button type="button" aria-expanded={i === open} aria-label={`Show ${w.title}`} onClick={() => setOpen(i)} />
        </li>
      ))}
    </ul>
  )
}
