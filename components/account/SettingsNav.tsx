'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Bell, ChevronDown, Eye, KeyRound, Landmark, Share2 } from 'lucide-react'
import s from './account.module.css'

const PAGES = [
  { href: '/settings', label: 'Payout methods', icon: Landmark },
  { href: '/settings/privacy', label: 'Privacy and links', icon: Eye },
  { href: '/settings/social', label: 'Connected accounts', icon: Share2 },
  { href: '/settings/notifications', label: 'Notifications', icon: Bell },
  { href: '/settings/security', label: 'Password and security', icon: KeyRound },
]

export default function SettingsNav() {
  const path = usePathname()
  // Remembers which page it was opened on, so it folds away after each choice.
  const [openOn, setOpenOn] = useState<string | null>(null)
  const open = openOn === path
  const here = PAGES.find((p) => p.href === path) ?? PAGES[0]
  return (
    <nav className={s.nav} aria-label="Settings" onKeyDown={(e) => e.key === 'Escape' && setOpenOn(null)}>
      <button type="button" aria-expanded={open} aria-controls="settings-pages" onClick={() => setOpenOn(open ? null : path)}>
        {here.label} <ChevronDown size={22} aria-hidden />
      </button>
      <ul id="settings-pages" data-open={open || undefined}>
        {PAGES.map(({ href, label, icon: Icon }) => (
          <li key={href}>
            <Link href={href} aria-current={href === path ? 'page' : undefined} onClick={() => setOpenOn(null)}>
              <Icon size={21} aria-hidden /> {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
