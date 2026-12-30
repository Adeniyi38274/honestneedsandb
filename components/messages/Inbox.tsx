'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Archive, ArrowLeft, Search } from 'lucide-react'
import { useConversation, useConversations, useMarkConversationRead } from '@/api/hooks/useMessaging'
import a from '@/components/account/account.module.css'
import { Field } from '@/components/account/Field'
import { plural, when } from '@/components/studio/data'
import { Button } from '@/components/ui/Button'
import { useMessagingSocket } from '@/hooks/useMessagingSocket'
import { useAuthUserId } from '@/store/authStore'
import type { Conversation, ConversationContext } from '@/types/messaging'
import Face from './Face'
import Thread from './Thread'
import s from './messages.module.css'

const FILTERS: ['all' | ConversationContext | 'archived', string][] = [
  ['all', 'All'],
  ['campaign', 'Campaigns'],
  ['volunteer', 'Volunteers'],
  ['sponsor', 'Sponsors'],
  ['archived', 'Archived'],
]
export const personOf = (c?: Conversation | null) => c?.other_participant?.display_name || 'Someone'

/** Conversations on the left, the open one on the right. On a phone, one at a time. */
export default function Inbox() {
  const router = useRouter()
  // The address holds which conversation is open, so Back and shared links work.
  const id = useSearchParams().get('c') ?? undefined
  const me = useAuthUserId() || ''
  const { connected, sendTyping } = useMessagingSocket()
  const [find, setFind] = useState('')
  const [show, setShow] = useState<(typeof FILTERS)[number][0]>('all')
  const [limit, setLimit] = useState(30)
  const list = useConversations({ limit, ...(show === 'archived' ? { archived: true } : show !== 'all' && { context_type: show }) })
  const single = useConversation(id)
  const read = useMarkConversationRead()
  const all = list.data?.data ?? []
  const word = find.trim().toLowerCase()
  const rows = word ? all.filter((c) => [personOf(c), c.last_message?.body, c.campaign?.title].some((t) => t?.toLowerCase().includes(word))) : all
  const open = all.find((c) => c.conversation_id === id) ?? single.data
  const unread = open?.unread_count ?? 0

  // Anything that arrives while a conversation is on screen counts as read.
  const { mutate: markRead } = read
  useEffect(() => {
    if (id && unread > 0) markRead(id)
  }, [id, unread, markRead])

  return (
    <div className={a.page} data-quiet="">
      <div className={s.inbox} data-open={id ? '' : undefined}>
        <section className={s.list} aria-label="Conversations">
          <h1>Messages</h1>
          <Field label="Search" type="search" lead={<Search size={20} aria-hidden />} value={find} onChange={(e) => setFind(e.target.value)} />
          <div className={s.filters} role="group" aria-label="Show">
            {FILTERS.map(([key, label]) => (
              <button key={key} type="button" aria-pressed={show === key} onClick={() => setShow(key)}>
                {label}
              </button>
            ))}
          </div>
          {list.isLoading ? (
            <p className={s.hush}>Loading your messages</p>
          ) : list.isError ? (
            <div className={s.hush}>
              <p>We couldn’t load your messages.</p>
              <Button onClick={() => list.refetch()}>Try again</Button>
            </div>
          ) : rows.length === 0 ? (
            <div className={s.hush}>
              {show === 'archived' && <Archive size={30} aria-hidden />}
              <p>{word ? 'No messages match that.' : show === 'archived' ? 'Conversations you archive are kept here.' : show === 'all' ? 'No messages yet. When you write to someone from their campaign, it starts here.' : 'Nothing here yet.'}</p>
            </div>
          ) : (
            <ul>
              {rows.map((c) => (
                <li key={c.conversation_id}>
                  <Link href={`/messages?c=${encodeURIComponent(c.conversation_id)}`} scroll={false} aria-current={c.conversation_id === id || undefined} data-unread={(c.unread_count > 0 && c.conversation_id !== id) || undefined}>
                    <Face name={personOf(c)} src={c.other_participant?.avatar_url} />
                    <span>
                      <strong>{personOf(c)}</strong>
                      <span>{c.last_message?.body || (c.last_message ? 'Sent a photo' : 'No messages yet')}</span>
                      {c.campaign?.title && <small>{c.campaign.title}</small>}
                    </span>
                    <span>
                      {c.last_message?.sent_at && <time dateTime={c.last_message.sent_at}>{when(c.last_message.sent_at).replace(' ago', '')}</time>}
                      {c.unread_count > 0 && c.conversation_id !== id && (
                        <b>
                          {c.unread_count > 99 ? '99+' : c.unread_count}
                          <span className="sr-only"> unread</span>
                        </b>
                      )}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {list.data?.pagination.hasMore && !word && (
            <Button variant="secondary" fullWidth isLoading={list.isFetching} onClick={() => setLimit(limit + 30)}>
              Show {plural(Math.min(30, Math.max(1, list.data.pagination.total - all.length)), 'more', 'more')}
            </Button>
          )}
        </section>

        <section className={s.thread} aria-label={open ? `Conversation with ${personOf(open)}` : 'Conversation'} data-action-bar={id ? '' : undefined}>
          {!id ? (
            <div className={s.letters}>
              <div aria-hidden="true">
                <i />
                <i />
                <i />
              </div>
              <p>Choose a conversation to read it.</p>
            </div>
          ) : !open ? (
            <div className={s.letters}>
              <p>{single.isLoading || list.isLoading ? 'Opening the conversation' : 'We couldn’t open this conversation. It may have been deleted.'}</p>
              <Button variant="secondary" icon={ArrowLeft} onClick={() => router.replace('/messages')}>
                All messages
              </Button>
            </div>
          ) : (
            // A new key for each conversation, so half-written words never follow you to another person.
            <Thread key={id} conversation={open} me={me} live={connected} onTyping={(on) => sendTyping(id, on)} />
          )}
        </section>
      </div>
    </div>
  )
}
