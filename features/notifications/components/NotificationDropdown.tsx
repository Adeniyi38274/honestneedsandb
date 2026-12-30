'use client'

import type { CSSProperties } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { useMarkAllNotificationsRead, useMarkNotificationRead, useNotificationFeed } from '@/api/hooks/useNotifications'
import { when } from '@/components/studio/data'
import { Button } from '@/components/ui/Button'
import type { AppNotification } from '@/types/messaging'
import { iconFor } from '../kinds'
import s from './notifications.module.css'

/** The latest notifications, hung under the bell. On phones it rises from the bottom instead. */
export function NotificationDropdown({ anchor, onClose }: { anchor?: DOMRect | null; onClose: () => void }) {
  const router = useRouter()
  const still = useReducedMotion()
  const { data, isLoading, isError, refetch } = useNotificationFeed(undefined, 15)
  const markAll = useMarkAllNotificationsRead()
  const markOne = useMarkNotificationRead()

  // Placed from the bell itself, because the panel is drawn on <body> to escape the header.
  const vw = typeof window === 'undefined' ? 1024 : window.innerWidth
  const phone = vw <= 600
  const place: CSSProperties = phone
    ? { left: 0, right: 0, bottom: 0, maxHeight: '82dvh', borderRadius: '24px 24px 0 0', transformOrigin: '50% 100%' }
    : { top: anchor ? anchor.bottom + 12 : 76, right: anchor ? Math.max(12, vw - anchor.right) : 16, width: 420, maxHeight: 'min(620px, calc(100dvh - 110px))', transformOrigin: '50% 0' }

  const items = data?.items ?? []
  const go = (to: string) => {
    router.push(to)
    onClose()
  }
  const open = (n: AppNotification) => {
    if (!n.read) markOne.mutate(n.id)
    if (n.action_url) go(n.action_url)
  }
  const away = still ? { opacity: 0 } : phone ? { y: '100%' } : { opacity: 0, rotateX: -38, y: -6 }
  return (
    <motion.div data-notif-panel role="dialog" aria-label="Notifications" className={s.panel} style={{ ...place, transformPerspective: 1100 }} initial={away} animate={{ opacity: 1, rotateX: 0, y: 0 }} exit={away} transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}>
      <header>
        <h3>Notifications</h3>
        {items.some((n) => !n.read) && (
          <button type="button" onClick={() => markAll.mutate()} disabled={markAll.isPending}>
            Mark all as read
          </button>
        )}
      </header>
      <div className={s.scroll}>
        {isLoading ? (
          <p role="status">Loading</p>
        ) : isError ? (
          <p>
            We couldn’t load these.
            <br />
            <button type="button" className={s.retry} onClick={() => refetch()}>
              Try again
            </button>
          </p>
        ) : items.length === 0 ? (
          <p>Nothing new right now.</p>
        ) : (
          <ul className={s.list} style={{ marginTop: 0 }}>
            {items.map((n) => {
              const Icon = iconFor(n.type)
              return (
                <li key={n.id} data-new={n.read ? undefined : ''}>
                  <button type="button" className={s.open} onClick={() => open(n)}>
                    <Icon aria-hidden />
                    <span>
                      <strong>{n.title}</strong>
                      <small>{n.message}</small>
                      <small>{when(n.created_at)}</small>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
      <footer>
        <Button size="lg" variant="secondary" onClick={() => go('/notifications')}>
          See all notifications
        </Button>
      </footer>
    </motion.div>
  )
}
