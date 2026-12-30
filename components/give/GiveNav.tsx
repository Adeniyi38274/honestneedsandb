'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import a from '@/components/account/account.module.css'
import s from './give.module.css'

const PLACES = [
  ['/donations', 'Donations'],
  ['/donor-analytics', 'Your giving'],
  ['/prayers', 'Prayers'],
]

/** The three pages about what someone has given. */
export default function GiveNav() {
  const here = usePathname()
  return (
    <nav className={`${a.tabs} ${s.nav}`} aria-label="Your giving">
      {PLACES.map(([href, name]) => (
        <Link key={href} href={href} aria-current={here === href ? 'page' : undefined}>
          {name}
        </Link>
      ))}
    </nav>
  )
}
