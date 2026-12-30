'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { useAdminRefresh, useBroadcasts } from '@/api/hooks/useAdmin'
import { adminService } from '@/api/services/adminService'
import { Field, TextField } from '@/components/account/Field'
import a from '@/components/account/account.module.css'
import { plural, whole } from '@/components/studio/data'
import { Button } from '@/components/ui/Button'
import { getApiErrorMessage } from '@/lib/api'
import { adminMarketingService } from '@/services/supportService'
import { timeOf } from './data'
import { useMay } from './nav'
import { Ask, Load, None, Pager, State, Top, type Question } from './parts'
import s from './admin.module.css'

/** What the server expects before it sends to real people. */
const PHRASE = 'yes-send-live'
const BLANK = '<p>Hi {{first_name}},</p>\n<p></p>'

export default function Outreach() {
  const [kind, setKind] = useState<'email' | 'note'>('note')
  return (
    <>
      <Top title="Message everyone">Reach many members at once. You can’t take a message back, so check it carefully.</Top>
      <div className={s.tabs} role="group" aria-label="Kind of message">
        <button type="button" aria-pressed={kind === 'note'} onClick={() => setKind('note')}>
          Notification on the site
        </button>
        <button type="button" aria-pressed={kind === 'email'} onClick={() => setKind('email')}>
          Email
        </button>
      </div>
      {kind === 'email' ? <Email /> : <Note />}
    </>
  )
}

function Email() {
  const act = useMay()('marketing:send')
  const lists = useQuery({ queryKey: ['admin', 'mailing-lists'], queryFn: adminMarketingService.listSegments })
  const [picked, setPicked] = useState<string[]>([])
  const [name, setName] = useState('')
  const [subject, setSubject] = useState('')
  const [html, setHtml] = useState(BLANK)
  const [at, setAt] = useState('')
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const [seen, setSeen] = useState<{ key: string; html: string; subject: string; people: number } | null>(null)
  const [phrase, setPhrase] = useState('')
  const [count, setCount] = useState('')
  const [sent, setSent] = useState('')

  const mail = { name: name.trim(), subject: subject.trim(), html, list_ids: picked, send_at: at ? new Date(at).toISOString() : null }
  // Any change after the preview means checking it again: only what was seen can be sent.
  const key = JSON.stringify(mail)
  const ready = seen?.key === key
  const errors = { name: mail.name ? '' : 'Give it a name', subject: mail.subject ? '' : 'Write a subject', html: html.replace(/<[^>]*>|\{\{.*?\}\}/g, '').trim() ? '' : 'Write the email', lists: picked.length ? '' : 'Choose who gets it' }

  const attempt = async (work: () => Promise<void>, failed: string) => {
    setBusy(true)
    try {
      await work()
    } catch (e) {
      toast.error(getApiErrorMessage(e, failed))
    } finally {
      setBusy(false)
    }
  }
  const look = () => {
    setTried(true)
    setSent('')
    if (Object.values(errors).some(Boolean)) return
    void attempt(async () => {
      const r = await adminMarketingService.send({ ...mail, dry_run: true })
      setSeen({ key, html: r.preview?.html ?? html, subject: r.preview?.subject ?? mail.subject, people: r.total_contacts ?? 0 })
      setPhrase('')
      setCount('')
    }, 'The preview didn’t load. Try again.')
  }
  const send = () =>
    attempt(async () => {
      const r = await adminMarketingService.send({ ...mail, dry_run: false, confirm: PHRASE, confirm_contact_count: seen!.people })
      setSent(at ? `It will go out ${timeOf(r.scheduled_at ?? mail.send_at)}.` : `It’s on its way to ${plural(seen!.people, 'person', 'people')}.`)
      setSeen(null)
      setTried(false)
      setName('')
      setSubject('')
      setHtml(BLANK)
      setPicked([])
      setAt('')
      toast.success(at ? 'Email scheduled' : 'Email sent')
    }, 'The email wasn’t sent. Try again.')

  return (
    <div className={s.stack}>
      <section>
        <h2>Write it</h2>
        <div className={s.form} style={{ marginTop: 26, maxWidth: 760 }}>
          <Field label="Name" hint="Only staff see this" value={name} error={tried ? errors.name : ''} onChange={(e) => setName(e.target.value)} />
          <Field label="Subject" value={subject} error={tried ? errors.subject : ''} onChange={(e) => setSubject(e.target.value)} />
          <TextField label="Email" className={s.code} spellCheck={false} rows={10} value={html} error={tried ? errors.html : ''} hint="Written in HTML. {{first_name}} becomes each person’s name." onChange={(e) => setHtml(e.target.value)} />
          <Load from={lists} what="mailing lists">
            {(all) =>
              all.length ? (
                <fieldset className={s.checks}>
                  <legend>Who gets it?</legend>
                  {all.map((l) => (
                    <label key={l.id}>
                      <input type="checkbox" checked={picked.includes(l.id)} onChange={() => setPicked((x) => (x.includes(l.id) ? x.filter((i) => i !== l.id) : [...x, l.id]))} />
                      <span>
                        {l.name}
                        <small>{plural(l.contact_count, 'person', 'people')}</small>
                      </span>
                    </label>
                  ))}
                  {tried && errors.lists && (
                    <p className={a.problem} role="alert">
                      {errors.lists}
                    </p>
                  )}
                </fieldset>
              ) : (
                <None>You don’t have any mailing lists yet.</None>
              )
            }
          </Load>
          <Field label="Send it later (optional)" type="datetime-local" value={at} onChange={(e) => setAt(e.target.value)} />
          <Button size="lg" disabled={!act} isLoading={busy && !ready} onClick={look} style={{ justifySelf: 'start' }}>
            {seen && !ready ? 'Check it again' : 'Check it first'}
          </Button>
          {seen && !ready && <p style={{ margin: 0 }}>You changed something, so check it again before you send.</p>}
        </div>
      </section>
      {sent && (
        <p className={s.none} role="status" style={{ margin: 0 }}>
          {sent}
        </p>
      )}
      {ready && seen && (
        <section>
          <h2>This is what people get</h2>
          <p style={{ margin: '14px 0 20px' }}>
            <strong>{seen.subject}</strong>, to {plural(seen.people, 'person', 'people')}
          </p>
          <iframe className={s.mail} title="Email preview" sandbox="" srcDoc={seen.html} />
          <div className={s.form} style={{ marginTop: 30, maxWidth: 560 }}>
            <Field label={`Type ${PHRASE} to send it`} value={phrase} autoCapitalize="none" autoComplete="off" spellCheck={false} onChange={(e) => setPhrase(e.target.value)} />
            <Field label={`Type how many people get it (${whole(seen.people)})`} inputMode="numeric" autoComplete="off" value={count} onChange={(e) => setCount(e.target.value)} />
            <Button size="lg" variant="danger" isLoading={busy} disabled={phrase.trim() !== PHRASE || Number(count.replace(/,/g, '') || NaN) !== seen.people || !seen.people} onClick={send} style={{ justifySelf: 'start' }}>
              {at ? 'Send it later' : 'Send it now'}
            </Button>
          </div>
        </section>
      )}
    </div>
  )
}

function Note() {
  const act = useMay()('marketing:send')
  const audience = useQuery({ queryKey: ['admin', 'audience'], queryFn: adminService.broadcastAudience, enabled: act })
  const [page, setPage] = useState(1)
  const past = useBroadcasts({ page, limit: 10 })
  const refresh = useAdminRefresh()
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')
  const [tried, setTried] = useState(false)
  const [q, setQ] = useState<Question | null>(null)
  const people = audience.data
  const send = () => {
    setTried(true)
    if (!title.trim() || !message.trim() || people === undefined) return
    setQ({
      title: `Send this to ${plural(people, 'person', 'people')}?`,
      text: (
        <>
          <strong>{title}</strong>
          <p style={{ whiteSpace: 'pre-line' }}>{message}</p>
        </>
      ),
      action: 'Send it',
      done: 'Sent',
      run: async () => {
        try {
          await adminService.createBroadcast({ title: title.trim(), message: message.trim(), confirm_count: people })
          setTitle('')
          setMessage('')
          setTried(false)
        } finally {
          // The count may have changed, and a send that stopped part-way is on the list too.
          refresh()
        }
      },
    })
  }
  return (
    <div className={s.stack}>
      {act && (
        <section>
          <h2>Write it</h2>
          <div className={s.form} style={{ marginTop: 26, maxWidth: 680 }}>
            <Field label="Title" maxLength={150} value={title} error={tried && !title.trim() ? 'Write a title' : ''} onChange={(e) => setTitle(e.target.value)} />
            <TextField label="Message" maxLength={2000} value={message} rows={4} error={tried && !message.trim() ? 'Write a message' : ''} onChange={(e) => setMessage(e.target.value)} />
            <Load from={audience} what="how many people get it">
              {(n) => <p style={{ margin: 0 }}>It goes to {plural(n, 'person', 'people')}: everyone with an open account. They’ll see it under the bell.</p>}
            </Load>
            <Button size="lg" disabled={people === undefined} onClick={send} style={{ justifySelf: 'start' }}>
              Send it
            </Button>
          </div>
        </section>
      )}
      <section>
        <h2>Already sent</h2>
        <Load from={past} what="past messages">
          {({ broadcasts, pagination }) =>
            broadcasts.length ? (
              <>
                <ul className={s.list}>
                  {broadcasts.map((b) => (
                    <li key={b._id} className={s.item}>
                      <div>
                        <h3>{b.title}</h3>
                        <p className={s.meta}>
                          <span>{timeOf(b.created_at)}</span>
                          <span>By {b.created_by?.display_name ?? 'someone who has left'}</span>
                          <span>To {plural(b.execution?.successful_sends ?? 0, 'person', 'people')}</span>
                        </p>
                        <p className={s.words}>{b.message}</p>
                      </div>
                      <State of={b.status} />
                    </li>
                  ))}
                </ul>
                <Pager of={pagination} onPage={setPage} />
              </>
            ) : (
              <None>Nothing has been sent yet.</None>
            )
          }
        </Load>
      </section>
      <Ask q={q} onClose={() => setQ(null)} />
    </div>
  )
}
