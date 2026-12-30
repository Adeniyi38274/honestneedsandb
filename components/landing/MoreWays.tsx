'use client'

import { useRef, type CSSProperties } from 'react'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { useScrollProgress } from './useScrollProgress'
import s from './landing.module.css'

const PANELS = [
  { title: 'Hope Responders', text: 'Post an urgent request, or answer one from someone near you.', href: '/hope-responders', cta: 'Get or give urgent help' },
  { title: 'Volunteer', text: 'Lend your time and skills where they make a difference.', href: '/opportunities', cta: 'Find an opportunity' },
  { title: 'Local businesses', text: 'Discover the businesses giving back through Honest Need.', href: '/business', cta: 'Open the directory' },
  { title: 'Giveaways', text: 'Enter to win products and services donated by businesses.', href: '/giveaways', cta: 'See giveaways' },
]

/** A folded leaflet that opens as it scrolls into view. */
export default function MoreWays() {
  const sheet = useRef<HTMLUListElement>(null)
  useScrollProgress(
    sheet,
    (p) => sheet.current?.style.setProperty('--fold', `${((1 - p) ** 1.6 * 66).toFixed(2)}deg`),
    { start: (h) => h * 0.92, end: (h) => h * (window.innerWidth <= 760 ? 1.02 : 0.72), calm: 1 }
  )

  return (
    <ul ref={sheet} className={s.leaflet}>
      {PANELS.map((p, i) => (
        <li key={p.title} style={{ '--i': i } as CSSProperties}>
          <Link href={p.href}>
            <h3>{p.title}</h3>
            <p>{p.text}</p>
            <span>
              {p.cta} <ArrowUpRight size={20} aria-hidden />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
