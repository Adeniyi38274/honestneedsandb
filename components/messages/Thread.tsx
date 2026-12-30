'use client'

import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, EllipsisVertical, Paperclip } from 'lucide-react'
import { toast } from 'react-toastify'
import { useConversationActions, useMessageActions, useMessageThread, useSendMessage } from '@/api/hooks/useMessaging'
import { Modal } from '@/components/Modal'
import { Button } from '@/components/ui/Button'
import { getApiErrorMessage } from '@/lib/api'
import { useMessagingUiStore } from '@/store/messagingUiStore'
import type { Conversation, Message } from '@/types/messaging'
import Composer from './Composer'
import Face from './Face'
import { personOf } from './Inbox'
import s from './messages.module.css'

const dayOf = (at: string) => {
  const d = new Date(at)
  const today = new Date()
  const gap = Math.round((new Date(today.toDateString()).getTime() - new Date(d.toDateString()).getTime()) / 864e5)
  return gap === 0 ? 'Today' : gap === 1 ? 'Yesterday' : d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', ...(d.getFullYear() !== today.getFullYear() && { year: 'numeric' }) })
}
const timeOf = (at: string) => new Date(at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })

export default function Thread({ conversation: c, me, live, onTyping }: { conversation: Conversation; me: string; live: boolean; onTyping: (on: boolean) => void }) {
  const router = useRouter()
  const id = c.conversation_id
  const thread = useMessageThread(id)
  const send = useSendMessage(id, me)
  const acts = useMessageActions(id)
  const typing = useMessagingUiStore((st) => !!st.typingByConversation[id])
  const log = useRef<HTMLDivElement>(null)
  const atEnd = useRef(true)
  const [editing, setEditing] = useState<Message | null>(null)
  const [deleting, setDeleting] = useState<Message | null>(null)
  const messages = [...(thread.data?.pages.flatMap((p) => p.data) ?? [])].reverse()
  const last = messages[messages.length - 1]?.message_id
  const first = messages[0]?.message_id
  const tall = useRef(0)

  // Without a live connection, look for new messages now and then.
  const { refetch } = thread
  useEffect(() => {
    if (live) return
    const timer = setInterval(() => document.visibilityState === 'visible' && void refetch(), 15_000)
    return () => clearInterval(timer)
  }, [live, refetch])

  // Follow new messages when already at the end; keep the place when older ones load above.
  useLayoutEffect(() => {
    const el = log.current
    if (el && atEnd.current) el.scrollTop = el.scrollHeight
  }, [last, typing])
  useLayoutEffect(() => {
    const el = log.current
    if (el && !atEnd.current && tall.current) el.scrollTop += el.scrollHeight - tall.current
    tall.current = 0
  }, [first])

  const name = personOf(c)
  return (
    <>
      <header className={s.head}>
        <button type="button" className={s.round} aria-label="All messages" onClick={() => router.push('/messages', { scroll: false })}>
          <ArrowLeft size={24} />
        </button>
        <Face name={name} src={c.other_participant?.avatar_url} />
        <div>
          <h2>{name}</h2>
          {c.campaign?.title && (c.campaign._id ? <Link href={`/campaigns/${c.campaign._id}`}>{c.campaign.title}</Link> : <p>{c.campaign.title}</p>)}
        </div>
        <Options c={c} name={name} />
      </header>
      <div
        ref={log}
        className={s.log}
        role="log"
        aria-live="polite"
        tabIndex={0}
        aria-label="Messages"
        onScroll={(e) => {
          const el = e.currentTarget
          atEnd.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120
        }}
      >
        {thread.hasNextPage && (
          <Button
            variant="secondary"
            isLoading={thread.isFetchingNextPage}
            onClick={() => {
              tall.current = log.current?.scrollHeight ?? 0
              atEnd.current = false
              void thread.fetchNextPage()
            }}
          >
            Earlier messages
          </Button>
        )}
        {thread.isLoading ? (
          <p className={s.note}>Loading</p>
        ) : thread.isError && messages.length === 0 ? (
          <div className={s.note}>
            <p>We couldn’t load these messages.</p>
            <Button onClick={() => thread.refetch()}>Try again</Button>
          </div>
        ) : messages.length === 0 ? (
          <p className={s.note}>Say hello to {name}.</p>
        ) : null}
        {messages.map((m, i) => {
          const mine = m.sender_id === me
          const newDay = i === 0 || dayOf(messages[i - 1].created_at) !== dayOf(m.created_at)
          return (
            <Fragment key={m._tempId ?? m.message_id}>
              {newDay && <p className={s.day}>{dayOf(m.created_at)}</p>}
              {m.is_system ? (
                <p className={s.note}>{m.body}</p>
              ) : (
                <article className={s.bubble} data-mine={mine || undefined} data-state={m._status}>
                  {m.attachments?.map((f) =>
                    f.type === 'image' ? (
                      <a key={f.url} href={f.url} target="_blank" rel="noopener noreferrer">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={f.url} alt={f.name || 'Photo'} onLoad={() => atEnd.current && log.current?.scrollTo({ top: log.current.scrollHeight })} />
                      </a>
                    ) : (
                      <a key={f.url} href={f.url} target="_blank" rel="noopener noreferrer">
                        <Paperclip size={18} aria-hidden /> {f.name || 'File'}
                      </a>
                    )
                  )}
                  {m.body && <p>{m.body}</p>}
                  <footer>
                    {timeOf(m.created_at)}
                    {m.edited && ', edited'}
                    {mine && (m._status === 'sending' ? ', sending' : i === messages.length - 1 ? (m.read ? ', read' : ', sent') : '')}
                    {mine && m._status !== 'sending' && (
                      <span>
                        {m.body && (
                          <button type="button" onClick={() => setEditing(m)}>
                            Edit
                          </button>
                        )}
                        <button type="button" onClick={() => setDeleting(m)}>
                          Delete
                        </button>
                      </span>
                    )}
                  </footer>
                </article>
              )}
            </Fragment>
          )
        })}
        {typing && (
          <p className={s.typing}>
            <i /> <i /> <i />
            <span className="sr-only">{name} is typing</span>
          </p>
        )}
      </div>
      <Composer
        key={editing?.message_id ?? 'new'}
        closed={
          c.unavailable
            ? 'This person can’t receive messages any more.'
            : c.blocked_by_me
              ? 'You’ve blocked this person. Unblock them from the options above to write again.'
              : c.is_blocked
                ? 'You can’t message this person.'
                : ''
        }
        editing={editing?.body}
        onCancel={() => setEditing(null)}
        onTyping={onTyping}
        onSend={async (body, attachments) => {
          if (editing) {
            await acts.edit.mutateAsync({ messageId: editing.message_id, body })
            setEditing(null)
          } else {
            atEnd.current = true
            await send.mutateAsync({ body, attachments })
          }
        }}
      />
      {deleting && (
        <Ask
          title="Delete this message?"
          text={`It will disappear for you and for ${name}.`}
          action="Delete"
          onClose={() => setDeleting(null)}
          run={() => acts.remove.mutateAsync({ messageId: deleting.message_id, forEveryone: true })}
        />
      )}
    </>
  )
}

function Options({ c, name }: { c: Conversation; name: string }) {
  const router = useRouter()
  const { archive, mute, block, remove } = useConversationActions()
  const menu = useRef<HTMLDetailsElement>(null)
  const [asking, setAsking] = useState<'block' | 'delete' | null>(null)
  const id = c.conversation_id
  useEffect(() => {
    const away = (e: Event) => {
      const el = menu.current
      if (!el?.open) return
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !el.contains(e.target as Node)) el.open = false
    }
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', away)
    return () => {
      document.removeEventListener('pointerdown', away)
      document.removeEventListener('keydown', away)
    }
  }, [])
  const act = async (run: () => Promise<unknown>, done: string) => {
    if (menu.current) menu.current.open = false
    try {
      await run()
      toast.success(done)
    } catch (e) {
      toast.error(getApiErrorMessage(e, 'That didn’t go through. Try again.'))
    }
  }
  const ask = (what: 'block' | 'delete') => {
    if (menu.current) menu.current.open = false
    setAsking(what)
  }
  return (
    <>
      <details ref={menu} className={s.options}>
        <summary className={s.round} aria-label="Options">
          <EllipsisVertical size={24} />
        </summary>
        <div>
          <button type="button" onClick={() => act(() => mute.mutateAsync({ id, muted: !c.muted }), c.muted ? 'You’ll hear about new messages again' : 'You won’t be told about new messages')}>
            {c.muted ? 'Turn alerts on' : 'Turn alerts off'}
          </button>
          <button type="button" onClick={() => act(() => archive.mutateAsync({ id, archived: !c.archived }), c.archived ? 'Back in your messages' : 'Moved to Archived')}>
            {c.archived ? 'Move out of Archived' : 'Archive'}
          </button>
          <button type="button" onClick={() => (c.blocked_by_me ? act(() => block.mutateAsync({ id, blocked: false }), `${name} can write to you again`) : ask('block'))}>
            {c.blocked_by_me ? 'Unblock' : 'Block'}
          </button>
          <button type="button" data-danger="" onClick={() => ask('delete')}>
            Delete conversation
          </button>
        </div>
      </details>
      {asking === 'block' && <Ask title={`Block ${name}?`} text="Neither of you will be able to message the other. You can unblock them later." action="Block" onClose={() => setAsking(null)} run={() => block.mutateAsync({ id, blocked: true })} />}
      {asking === 'delete' && (
        <Ask
          title="Delete this conversation?"
          text={`It will be removed from your messages. ${name} will still have their copy.`}
          action="Delete"
          onClose={() => setAsking(null)}
          run={async () => {
            await remove.mutateAsync(id)
            router.replace('/messages')
          }}
        />
      )}
    </>
  )
}

function Ask({ title, text, action, run, onClose }: { title: string; text: string; action: string; run: () => Promise<unknown>; onClose: () => void }) {
  const [busy, setBusy] = useState(false)
  return (
    <Modal
      isOpen
      onClose={onClose}
      title={title}
      footer={
        <>
          <Button variant="secondary" size="lg" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="danger"
            size="lg"
            isLoading={busy}
            onClick={async () => {
              setBusy(true)
              try {
                await run()
                onClose()
              } catch (e) {
                toast.error(getApiErrorMessage(e, 'That didn’t go through. Try again.'))
                setBusy(false)
              }
            }}
          >
            {action}
          </Button>
        </>
      }
    >
      <p style={{ margin: 0 }}>{text}</p>
    </Modal>
  )
}
