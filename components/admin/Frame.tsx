'use client'

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ChevronDown, LayoutDashboard, ShieldX } from 'lucide-react'
import { useAdminDashboard, useAdminMe } from '@/api/hooks/useAdmin'
import a from '@/components/account/account.module.css'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { Failed } from '@/components/rewards/Shell'
import StatePage, { PageLoader } from '@/components/StatePage'
import { whole } from '@/components/studio/data'
import { Button } from '@/components/ui/Button'
import { noAccess } from './data'
import { ADMIN_MENU, can, currentLink } from './nav'
import s from './admin.module.css'

const STAFF: ['admin'] = ['admin']

/** Everything under /admin: staff only, with the menu beside it. */
export default function Frame({ children }: { children: ReactNode }) {
  return (
    <ProtectedRoute allowedRoles={STAFF}>
      <Inside>{children}</Inside>
    </ProtectedRoute>
  )
}

function Inside({ children }: { children: ReactNode }) {
  const { data: me, isLoading, error, refetch } = useAdminMe()
  if (isLoading) return <PageLoader label="Opening the staff pages" />
  if (noAccess(error)) {
    return (
      <StatePage sign={<ShieldX size={64} />} title="This account isn’t set up for staff pages" actions={<Button as="link" href="/" size="lg">Go home</Button>}>
        Ask another admin to give you a staff role.
      </StatePage>
    )
  }
  if (!me) return <Failed what="the staff pages" retry={refetch} />
  return (
    <div className={`${a.page} ${s.frame}`} data-quiet="">
      <Menu permissions={me.permissions} />
      <main>{children}</main>
    </div>
  )
}

function Menu({ permissions }: { permissions: string[] }) {
  const path = usePathname()
  const box = useRef<HTMLDetailsElement>(null)
  const { data } = useAdminDashboard(30, can(permissions, 'dashboard:view'))
  const here = currentLink(path)
  const Icon = here?.icon ?? LayoutDashboard

  // Always open beside the page on computers; a drop-down on phones.
  useEffect(() => {
    const wide = window.matchMedia('(min-width: 1101px)')
    const fit = () => box.current && (box.current.open = wide.matches)
    fit()
    wide.addEventListener('change', fit)
    return () => wide.removeEventListener('change', fit)
  }, [path])

  return (
    <aside className={s.menu}>
      <details ref={box}>
        <summary>
          <Icon size={22} aria-hidden /> {here?.label ?? 'Staff pages'} <ChevronDown size={22} aria-hidden />
        </summary>
        <nav aria-label="Staff pages">
          {ADMIN_MENU.map((group, i) => {
            const links = group.links.filter((l) => can(permissions, l.needs))
            return (
              links.length > 0 && (
                <div key={group.title} style={{ '--i': i } as CSSProperties}>
                  {group.title && <h2>{group.title}</h2>}
                  <ul>
                    {links.map(({ label, href, icon: LinkIcon, count }) => {
                      const waiting = data && count ? count(data) : 0
                      return (
                        <li key={href}>
                          <Link href={href} aria-current={here?.href === href ? 'page' : undefined}>
                            <LinkIcon aria-hidden /> {label}
                            {waiting > 0 && (
                              <b>
                                {waiting > 99 ? '99+' : whole(waiting)}
                                <span className="sr-only"> waiting</span>
                              </b>
                            )}
                          </Link>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              )
            )
          })}
        </nav>
      </details>
    </aside>
  )
}
