'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { isToday, isYesterday } from 'date-fns'
import { CloudOff, X } from 'lucide-react'
import { toast } from 'react-toastify'
import { useArchiveNotification, useMarkAllNotificationsRead, useMarkNotificationRead, useNotificationsInfinite } from '@/api/hooks/useNotifications'
import a from '@/components/account/account.module.css'
import StatePage, { PageLoader } from '@/components/StatePage'
import { when } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import { useMessagingSocket } from '@/hooks/useMessagingSocket'
import { getApiErrorMessage } from '@/lib/api'
import type { AppNotification } from '@/types/messaging'
import { iconFor, type Kind } from '../kinds'
import s from './notifications.module.css'

type Filter = 'all' | Extract<Kind, 'donations' | 'prayers' | 'campaigns' | 'messages' | 'earnings' | 'volunteering'>
const FILTERS: [Filter, string][] = [
  ['all', 'Everything'],
  ['donations', 'Gifts'],
  ['prayers', 'Prayers'],
  ['campaigns', 'Campaigns'],
  ['messages', 'Messages'],
  ['earnings', 'Earnings'],
  ['volunteering', 'Volunteering'],
]

const dayOf = (at: string) => (isToday(new Date(at)) ? 'Today' : isYesterday(new Date(at)) ? 'Yesterday' : 'Earlier')

export function NotificationsPage() {
  const router = useRouter()
  const [filter, setFilter] = useState<Filter>('all')
  const [gone, setGone] = useState<string[]>([])
  useMessagingSocket() // New ones arrive while the page is open

  const feed = useNotificationsInfinite(filter === 'all' ? undefined : filter)
  const markAll = useMarkAllNotificationsRead()
  const markOne = useMarkNotificationRead()
  const archive = useArchiveNotification()

  if (feed.isError && !feed.data)
    return (
      <StatePage sign={<CloudOff size={64} />} title="We couldn’t load your notifications" actions={<Button size="lg" onClick={() => feed.refetch()}>Try again</Button>}>
        Check your connection, then try again.
      </StatePage>
    )
  const all = feed.data?.pages.flatMap((p) => p.items) ?? []
  const list = all
  const days = ['Today', 'Yesterday', 'Earlier'].map((label) => ({ label, items: list.filter((n) => dayOf(n.created_at) === label) })).filter((d) => d.items.length)

  const open = (n: AppNotification) => {
    if (!n.read) markOne.mutate(n.id)
    if (n.action_url) router.push(n.action_url)
  }
  const clear = (n: AppNotification) => {
    setGone((now) => [...now, n.id])
    archive.mutate(n.id, {
      onError: (e) => {
        setGone((now) => now.filter((id) => id !== n.id))
        toast.error(getApiErrorMessage(e, 'That wasn’t cleared. Try again.'))
      },
    })
  }
  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap} style={{ maxWidth: 860 }}>
        <div className={st.headRow}>
          <h1>Notifications</h1>
          {all.some((n) => !n.read) && (
            <Button variant="secondary" isLoading={markAll.isPending} onClick={() => markAll.mutate(undefined, { onError: (e) => toast.error(getApiErrorMessage(e, 'Those weren’t marked as read. Try again.')) })}>
              Mark all as read
            </Button>
          )}
        </div>
        <div className={st.pills} role="group" aria-label="Show" style={{ marginTop: 28 }}>
          {FILTERS.map(([key, label]) => (
            <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)}>
              {label}
            </button>
          ))}
        </div>
        {feed.isLoading ? (
          <PageLoader label="Loading notifications" />
        ) : (
          <div className={st.stack} style={{ marginTop: 44, gap: 48 }}>
            {days.map((d) => (
              <section key={d.label}>
                <h2>{d.label}</h2>
                <ul className={s.list}>
                  {d.items.map((n) => {
                    const Icon = iconFor(n.type)
                    return (
                      <li key={n.id} data-new={n.read ? undefined : ''} data-gone={gone.includes(n.id) || undefined}>
                        <button type="button" className={s.open} onClick={() => open(n)}>
                          <Icon aria-hidden />
                          <span>
                            <strong>{n.title}</strong>
                            <small>{n.message}</small>
                            <small>
                              {when(n.created_at)}
                              {!n.read && ', new'}
                            </small>
                          </span>
                        </button>
                        <button type="button" className={s.away} aria-label={`Clear “${n.title}”`} onClick={() => clear(n)}>
                          <X size={20} aria-hidden />
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </section>
            ))}
            {!days.length && <p className={st.none}>{feed.hasNextPage ? 'None of these are recent.' : filter === 'all' ? 'Nothing yet. We’ll tell you here when someone gives, prays or writes to you.' : 'Nothing like that yet.'}</p>}
            {feed.hasNextPage && (
              <div>
                <Button variant="secondary" size="lg" isLoading={feed.isFetchingNextPage} onClick={() => feed.fetchNextPage()}>
                  Show older ones
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
