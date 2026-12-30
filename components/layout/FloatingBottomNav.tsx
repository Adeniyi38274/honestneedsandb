'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { motion, useReducedMotion } from 'framer-motion'
import { Compass, Home, MessageCircle, Plus, User, type LucideIcon } from 'lucide-react'
import { useUnreadMessageCount } from '@/api/hooks/useMessaging'
import { homeRoute } from '@/lib/homeRoute'
import { useAuthStore } from '@/store/authStore'
import { useTucked } from './useTucked'
import s from './shell.module.css'

/**
 * Bottom bar for signed-in people on phones and tablets. It tucks away while
 * scrolling down and comes back on the way up.
 *
 * Hidden on /messages because the chat composer sits in the same place, and in
 * the admin area, which has its own navigation. A campaign and its donation
 * steps have their own bar with the main action in this spot.
 */
const HIDDEN = ['/login', '/register', '/forgot-password', '/reset-password', '/verify/email', '/auth', '/admin', '/messages']

const OWN_BAR = /^\/campaigns\/(?!new(\/|$))[^/]+(\/donate.*)?$/

const within = (path: string, href: string) => path === href || path.startsWith(href + '/')

export default function FloatingBottomNav() {
  const pathname = usePathname() || '/'
  const user = useAuthStore((st) => st.user)
  if (!user || pathname === '/' || OWN_BAR.test(pathname) || HIDDEN.some((p) => within(pathname, p))) return null
  return <Bar pathname={pathname} role={user.role} />
}

function Bar({ pathname, role }: { pathname: string; role?: string }) {
  const calm = useReducedMotion()
  const { data: unread = 0 } = useUnreadMessageCount()
  const tucked = useTucked()

  const home = homeRoute(role)
  const tab = (label: string, href: string, Icon: LucideIcon, count = 0) => {
    const active = within(pathname, href)
    return (
      <Link href={href} className={s.tab} aria-current={active ? 'page' : undefined} aria-label={count ? `${label}, ${count} unread` : undefined}>
        {active && (
          <motion.span
            layoutId="tab-pill"
            className={s.tabPill}
            transition={calm ? { duration: 0 } : { type: 'spring', stiffness: 460, damping: 38 }}
          />
        )}
        <Icon size={23} aria-hidden />
        {label}
        {count > 0 && <b className={s.count}>{count > 99 ? '99+' : count}</b>}
      </Link>
    )
  }

  return (
    <nav className={s.tabs} aria-label="Quick links" data-bottom-nav data-tucked={tucked}>
      {tab('Home', home, Home)}
      {tab('Browse', '/campaigns', Compass)}
      <Link href="/campaigns/new" className={s.create} aria-label="Start a campaign">
        <Plus size={28} aria-hidden />
      </Link>
      {tab('Messages', '/messages', MessageCircle, unread)}
      {tab('Profile', '/profile', User)}
    </nav>
  )
}
