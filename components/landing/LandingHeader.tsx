'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Menu, X } from 'lucide-react'
import { homeRoute } from '@/lib/homeRoute'
import { useAuthStore } from '@/store/authStore'
import s from './landing.module.css'

const LINKS = [
  { label: 'Browse', href: '#campaigns' },
  { label: 'How it works', href: '#how-it-works' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'Sponsorships', href: '/sponsorships' },
]
const MORE = [
  { label: 'Questions', href: '#questions' },
  { label: 'Contact', href: '/contact' },
]

export default function LandingHeader() {
  const router = useRouter()
  const { isAuthenticated, user, clearAuth } = useAuthStore()
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)

  // Hold the page still behind the open menu.
  useEffect(() => {
    if (!open) return
    document.documentElement.style.overflow = 'hidden'
    return () => {
      document.documentElement.style.overflow = ''
    }
  }, [open])

  const logOut = () => {
    clearAuth()
    close()
    router.push('/')
  }

  const account = isAuthenticated ? (
    <button type="button" className={s.navLink} onClick={logOut}>
      Log out
    </button>
  ) : (
    <Link href="/login" className={s.navLink} onClick={close}>
      Log in
    </Link>
  )

  return (
    <header className={s.header} onKeyDown={(e) => e.key === 'Escape' && close()}>
      <div className={s.headerInner}>
        <Link href="/" className={s.logo} aria-label="Honest Need home">
          <Image src="/landing/logo.webp" alt="" width={360} height={285} loading="eager" />
        </Link>

        <nav className={s.nav} aria-label="Main">
          {LINKS.map((l) => (
            <Link key={l.label} href={l.href} className={s.navLink}>
              {l.label}
            </Link>
          ))}
        </nav>

        <div className={s.headerActions}>
          <span className={s.desktopOnly}>{account}</span>
          <Link href={isAuthenticated ? homeRoute(user?.role) : '/campaigns/new'} className={`${s.btn} ${s.btnGreen}`}>
            {isAuthenticated ? 'Open app' : 'Start a campaign'}
          </Link>
          <button
            type="button"
            className={s.menuBtn}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="landing-menu"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {open && (
        <nav id="landing-menu" className={s.menu} aria-label="Mobile">
          {[...LINKS, ...MORE].map((l) => (
            <Link key={l.label} href={l.href} className={s.navLink} onClick={close}>
              {l.label}
            </Link>
          ))}
          {account}
        </nav>
      )}
    </header>
  )
}
