'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { BadgeCheck, ChevronDown, LogOut, Menu, Settings, User, X } from 'lucide-react'
import LocaleSelector from '@/components/layout/LocaleSelector'
import { NotificationBell } from '@/features/notifications/components/NotificationBell'
import { useMyUpgradeRequests } from '@/hooks/useCampaignUpgrade'
import { useFeatureSpotlights } from '@/hooks/useFeatureSpotlights'
import { useAuthStore } from '@/store/authStore'
import { isActiveLink, navGroups, primaryLinks, type NavLink } from './navLinks'
import s from './shell.module.css'

type Open = 'menu' | 'account' | null

const ACCOUNT = [
  { label: 'Profile', href: '/profile', icon: User },
  { label: 'Settings', href: '/settings', icon: Settings },
  { label: 'Verify identity', href: '/verify/identity', icon: BadgeCheck },
]

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase()

export default function Navbar() {
  const router = useRouter()
  const pathname = usePathname() || '/'
  const { isAuthenticated, user, clearAuth } = useAuthStore()
  const [open, setOpen] = useState<Open>(null)
  const root = useRef<HTMLElement>(null)
  const close = useCallback(() => setOpen(null), [])

  const role = isAuthenticated ? user?.role ?? 'user' : null
  // The sign-in response calls it `name`, the profile API `displayName`.
  const name = user?.displayName || (user as { name?: string } | null)?.name || user?.email || 'Account'

  // Counters are decoration: if either request fails the bar still renders.
  const { data: upgrades } = useMyUpgradeRequests('pending_owner_approval', isAuthenticated)
  const { items: spotlights } = useFeatureSpotlights('nav_badge')
  const counts = {
    upgradeRequests: isAuthenticated ? upgrades?.items?.length ?? 0 : 0,
    whatsNew: spotlights.filter((x) => x.is_new).length,
  }

  // Following any link closes whatever is open.
  const [lastPath, setLastPath] = useState(pathname)
  if (lastPath !== pathname) {
    setLastPath(pathname)
    setOpen(null)
  }

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    const onPress = (e: PointerEvent) => !root.current?.contains(e.target as Node) && close()
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPress)
    if (open === 'menu') document.documentElement.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPress)
      document.documentElement.style.overflow = ''
    }
  }, [open, close])

  const signOut = () => {
    clearAuth()
    close()
    router.push('/')
  }

  const item = (l: NavLink) => {
    const active = isActiveLink(pathname, l.href)
    const count = l.badge ? counts[l.badge] : 0
    const external = l.href.startsWith('http')
    return (
      <Link
        key={l.href}
        href={l.href}
        className={s.item}
        aria-current={active ? 'page' : undefined}
        onClick={close}
        {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      >
        <l.icon size={20} aria-hidden />
        <span>{l.label}</span>
        {count > 0 && <b className={s.count}>{count}</b>}
      </Link>
    )
  }

  const groups = navGroups(role)

  return (
    <header ref={root} className={s.header}>
      <div className={s.bar}>
        <Link href="/" className={s.logo} aria-label="Honest Need home">
          <Image src="/landing/logo.webp" alt="" width={360} height={285} loading="eager" />
        </Link>

        <nav className={s.primary} aria-label="Main">
          {primaryLinks(role).map((l) => (
            <Link key={l.href} href={l.href} aria-current={isActiveLink(pathname, l.href) ? 'page' : undefined}>
              {l.label}
            </Link>
          ))}
          <button
            type="button"
            aria-expanded={open === 'menu'}
            aria-controls="app-menu"
            onClick={() => setOpen(open === 'menu' ? null : 'menu')}
          >
            More <ChevronDown size={18} aria-hidden />
          </button>
        </nav>

        <div className={s.actions}>
          <span className={s.wideOnly}>
            <LocaleSelector compact />
          </span>
          {isAuthenticated ? (
            <>
              <NotificationBell />
              <div className={s.account}>
                <button
                  type="button"
                  className={s.avatarBtn}
                  aria-label={`Account menu for ${name}`}
                  aria-expanded={open === 'account'}
                  aria-controls="account-menu"
                  onClick={() => setOpen(open === 'account' ? null : 'account')}
                >
                  <span className={s.avatar}>{initials(name)}</span>
                  <ChevronDown size={18} aria-hidden />
                </button>
                {open === 'account' && (
                  <div id="account-menu" className={s.accountMenu}>
                    <p>
                      <strong>{name}</strong>
                      {user?.email && user.email !== name && <span>{user.email}</span>}
                    </p>
                    {ACCOUNT.map(item)}
                    <button type="button" className={s.item} onClick={signOut}>
                      <LogOut size={20} aria-hidden />
                      <span>Sign out</span>
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <Link href="/login" className={`${s.signIn} ${s.wideOnly}`}>
              Log in
            </Link>
          )}
          <Link href="/campaigns/new" className={`${s.cta} ${isAuthenticated ? s.wideOnly : ''}`}>
            Start a campaign
          </Link>
          <button
            type="button"
            className={s.menuBtn}
            aria-label={open === 'menu' ? 'Close menu' : 'Open menu'}
            aria-expanded={open === 'menu'}
            aria-controls="app-menu"
            onClick={() => setOpen(open === 'menu' ? null : 'menu')}
          >
            {open === 'menu' ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {open === 'menu' && (
        <nav id="app-menu" className={s.menu} aria-label="All pages">
          <div className={s.menuInner}>
            {isAuthenticated ? (
              <div className={s.menuUser}>
                <span className={s.avatar}>{initials(name)}</span>
                <p>
                  <strong>{name}</strong>
                  {user?.email && user.email !== name && <span>{user.email}</span>}
                </p>
                <div className={s.menuAccount}>{ACCOUNT.map(item)}</div>
              </div>
            ) : (
              <div className={s.menuAuth}>
                <Link href="/campaigns/new" className={`${s.cta} ${s.gold}`} onClick={close}>
                  Start a campaign
                </Link>
                <Link href="/login" className={`${s.cta} ${s.line}`} onClick={close}>
                  Log in
                </Link>
              </div>
            )}
            {groups.map((g) => (
              <section key={g.title} className={s.group}>
                <h2>{g.title}</h2>
                <div>{g.links.map(item)}</div>
              </section>
            ))}
            <div className={s.menuFoot}>
              <LocaleSelector />
              {isAuthenticated && (
                <button type="button" className={s.item} onClick={signOut}>
                  <LogOut size={20} aria-hidden />
                  <span>Sign out</span>
                </button>
              )}
            </div>
          </div>
        </nav>
      )}
    </header>
  )
}
