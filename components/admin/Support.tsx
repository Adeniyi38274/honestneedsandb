'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Sparkles } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { useAdminDo, useAdminRefresh } from '@/api/hooks/useAdmin'
import a from '@/components/account/account.module.css'
import { SelectField, TextField } from '@/components/account/Field'
import { TOPICS, topicName } from '@/components/support/data'
import { when } from '@/components/studio/data'
import { Button } from '@/components/ui/Button'
import { getApiErrorMessage } from '@/lib/api'
import { adminSupportService, type Ticket as TicketRow, type TicketStatus } from '@/services/supportService'
import type { Tone } from './data'
import { useMay } from './nav'
import { Ask, Load, None, Pager, Pairs, State, Top, type Question } from './parts'
import s from './admin.module.css'

const STATE: Record<TicketStatus, [string, Tone]> = {
  open: ['Waiting for us', 'bad'],
  pending: ['Waiting for them', 'wait'],
  resolved: ['Sorted', 'good'],
  closed: ['Closed', ''],
}
const URGENT: Partial<Record<TicketRow['priority'], string>> = { urgent: 'Urgent', high: 'Important' }
const SIZE = 25
const person = (who: TicketRow['user_id'] | TicketRow['assigned_to']) => (typeof who === 'object' && who ? who.display_name || who.email || 'A member' : '')

export function Support() {
  const [status, setStatus] = useState<TicketStatus | ''>('open')
  const [page, setPage] = useState(1)
  const found = useQuery({ queryKey: ['admin', 'support', status, page], queryFn: () => adminSupportService.queue({ status: status || undefined, page, limit: SIZE }) })
  return (
    <>
      <Top title="Support">Messages from people who asked for help.</Top>
      <div className={s.filters} data-few="">
        <SelectField label="Show" value={status} onChange={(v) => (setStatus(v as TicketStatus | ''), setPage(1))} options={[...Object.entries(STATE).map(([k, [name]]): [string, string] => [k, name]), ['', 'All messages']]} />
      </div>
      <Load from={found} what="messages">
        {({ items, total }) =>
          items.length ? (
            <>
              <ul className={s.list}>
                {items.map((t) => (
                  <li key={t._id} className={`${s.item} ${s.go}`}>
                    <div>
                      <h3>
                        <Link href={`/admin/support/${t._id}`}>{t.subject}</Link>
                      </h3>
                      <p className={s.meta}>
                        {URGENT[t.priority] && <strong>{URGENT[t.priority]}</strong>}
                        <span>{person(t.user_id) || 'A member'}</span>
                        <span>{topicName(t.category)}</span>
                        <span>{when(t.last_user_message_at ?? t.created_at)}</span>
                        <span>{t.assigned_to ? (person(t.assigned_to) ? `${person(t.assigned_to)} has it` : 'Someone has it') : 'Nobody has it yet'}</span>
                      </p>
                    </div>
                    <State as={STATE[t.status]} />
                  </li>
                ))}
              </ul>
              <Pager of={{ page, limit: SIZE, total, totalPages: Math.ceil(total / SIZE) }} onPage={setPage} />
            </>
          ) : (
            <None>{status === 'open' ? 'Nobody is waiting for a reply.' : 'No messages here.'}</None>
          )
        }
      </Load>
    </>
  )
}

export function Ticket({ id }: { id: string }) {
  const found = useQuery({ queryKey: ['admin', 'support', 'one', id], queryFn: () => adminSupportService.get(id) })
  const refresh = useAdminRefresh()
  const run = useAdminDo()
  const act = useMay()('support:act')
  const [text, setText] = useState('')
  const [drafted, setDrafted] = useState(false)
  const [warnings, setWarnings] = useState<string[]>([])
  const [busy, setBusy] = useState('')
  const [q, setQ] = useState<Question | null>(null)

  const attempt = async (what: string, work: () => Promise<void>, failed: string) => {
    setBusy(what)
    try {
      await work()
    } catch (e) {
      toast.error(getApiErrorMessage(e, failed))
    } finally {
      setBusy('')
    }
  }
  const reply = (internal: boolean) =>
    attempt(
      internal ? 'note' : 'reply',
      async () => {
        // An edited draft still began with AI, and stays marked that way.
        await adminSupportService.reply(id, text.trim(), { internal, ai_drafted: drafted })
        setText('')
        setDrafted(false)
        setWarnings([])
        toast.success(internal ? 'Note saved' : 'Reply sent')
        refresh()
      },
      'That didn’t send. Your words are still here.'
    )
  const draft = () =>
    attempt(
      'draft',
      async () => {
        const d = await adminSupportService.draftReply(id)
        setText(d.draft)
        setDrafted(true)
        setWarnings(d.warnings ?? [])
      },
      'We couldn’t write a draft. Try again.'
    )

  return (
    <>
      <Link href="/admin/support" className={a.link} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginBottom: 22 }}>
        <ArrowLeft size={20} aria-hidden /> Support
      </Link>
      <Load from={found} what="this message">
        {({ ticket: t, messages }) => {
          const name = person(t.user_id) || 'A member'
          const open = t.status === 'open' || t.status === 'pending'
          return (
            <>
              <h1 style={{ overflowWrap: 'anywhere', marginBottom: 18 }}>{t.subject}</h1>
              <State as={STATE[t.status]} />
              <div className={s.desk} style={{ marginTop: 38 }}>
                <section>
                  <ul className={s.thread}>
                    {messages.map((m) => (
                      <li key={m._id} data-staff={m.author_role === 'staff' || undefined} data-internal={m.internal || undefined}>
                        <header>
                          <strong>{m.author_role === 'user' ? name : 'Our team'}</strong>
                          <span>{when(m.created_at)}</span>
                          {m.internal && <span>Only staff can see this</span>}
                          {m.ai_drafted && <span>Drafted by AI</span>}
                        </header>
                        <p>{m.body}</p>
                      </li>
                    ))}
                  </ul>
                  {act && t.status !== 'closed' && (
                    <form className={s.form} style={{ marginTop: 38 }} onSubmit={(e) => (e.preventDefault(), void reply(false))}>
                      <TextField label="Your reply" value={text} rows={6} onChange={(e) => (setText(e.target.value), e.target.value || setDrafted(false))} hint={drafted ? 'AI wrote this draft. Check every fact before you send it.' : undefined} />
                      {warnings.map((w) => (
                        <p key={w} className={s.note} style={{ margin: 0 }}>
                          {w}
                        </p>
                      ))}
                      <div className={s.acts} style={{ margin: 0 }}>
                        <Button type="submit" size="lg" disabled={!text.trim() || !!busy} isLoading={busy === 'reply'}>
                          Send reply
                        </Button>
                        <Button size="lg" variant="secondary" type="button" disabled={!text.trim() || !!busy} isLoading={busy === 'note'} onClick={() => reply(true)}>
                          Save as a staff note
                        </Button>
                        <Button size="lg" variant="secondary" type="button" icon={Sparkles} disabled={!!busy} isLoading={busy === 'draft'} onClick={() => (text.trim() && !drafted ? setQ({ title: 'Replace what you’ve written?', text: 'The draft will take its place.', action: 'Replace it', run: async () => void draft() }) : draft())}>
                          Draft with AI
                        </Button>
                      </div>
                    </form>
                  )}
                </section>
                <section>
                  <h2>About this</h2>
                  <Pairs
                    rows={[
                      ['From', typeof t.user_id === 'object' ? <Link key="u" href={`/admin/users/${t.user_id._id}`}>{name}</Link> : name],
                      ['Email', typeof t.user_id === 'object' ? t.user_id.email : null],
                      ['About', TOPICS.some(([k]) => k === t.category) ? topicName(t.category) : null],
                      ['How urgent', URGENT[t.priority] ?? 'Normal'],
                      ['Who has it', t.assigned_to ? person(t.assigned_to) || 'Someone on the team' : 'Nobody yet'],
                      ['Sent', when(t.created_at)],
                    ]}
                  />
                  {act && t.status !== 'closed' && (
                    <div className={s.acts} style={{ marginTop: 26 }}>
                      {!t.assigned_to && <Button onClick={() => run(() => adminSupportService.assign(id), 'It’s yours')}>I’ll take it</Button>}
                      {open && (
                        <Button variant="secondary" onClick={() => run(() => adminSupportService.resolve(id), 'Marked as sorted')}>
                          Mark as sorted
                        </Button>
                      )}
                      <Button variant="secondary" onClick={() => setQ({ title: 'Close this for good?', text: 'Nobody will be able to reply to it.', action: 'Close it', danger: true, done: 'Closed', run: () => adminSupportService.close(id).then(refresh) })}>
                        Close
                      </Button>
                    </div>
                  )}
                </section>
              </div>
            </>
          )
        }}
      </Load>
      <Ask q={q} onClose={() => setQ(null)} />
    </>
  )
}
