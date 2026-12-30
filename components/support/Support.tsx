'use client'

import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { MessagesSquare } from 'lucide-react'
import a from '@/components/account/account.module.css'
import { Field, TextField } from '@/components/account/Field'
import { missing } from '@/components/business/data'
import Shell, { Failed, SignIn } from '@/components/rewards/Shell'
import StatePage, { PageLoader } from '@/components/StatePage'
import { when } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import v from '@/components/volunteer/volunteer.module.css'
import { getApiErrorMessage } from '@/lib/api'
import { supportService, type TicketCategory } from '@/services/supportService'
import { useAuthStore } from '@/store/authStore'
import { STATE, TOPICS, looksPrivate, topicName } from './data'
import s from './support.module.css'

const LIST = ['support', 'mine'] as const
const NoAccount = ({ title }: { title: string }) => (
  <Shell title={title} back={['/contact', 'Contact us']}>
    <SignIn>Log in to write to our team and read our replies. No account? You can still email or call us from the contact page.</SignIn>
  </Shell>
)
const Private = () => <p className={s.warn}>Please leave out card and Social Security numbers. We don’t need them to help you.</p>

/** Everything this person has asked us. */
export function Messages() {
  const signedIn = useAuthStore((state) => state.isAuthenticated)
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: LIST, queryFn: supportService.listMine, enabled: signedIn })
  if (!signedIn) return <NoAccount title="Get help" />
  if (isLoading) return <PageLoader label="Finding your messages" />
  if (isError && !data) return <Failed what="your messages" retry={refetch} />
  const rows = data ?? []
  return (
    <Shell title="Get help" lead="Tell us what’s wrong and a person on our team will answer here." back={['/contact', 'Contact us']}>
      <Button as="link" href="/support/new" size="xl" variant="gold">
        Write to us
      </Button>
      {rows.length === 0 ? (
        <p className={st.none}>You haven’t written to us yet.</p>
      ) : (
        <ul className={s.slips}>
          {rows.map((t) => {
            const [word, tone] = STATE[t.status] ?? STATE.open
            return (
              <li key={t._id} data-rise="">
                <Link href={`/support/${t._id}`} data-new={t.status === 'pending' || undefined}>
                  <span style={{ display: 'grid', gap: 6 }}>
                    <strong>{t.subject}</strong>
                    <small>
                      {topicName(t.category)}, sent {when(t.created_at)}
                    </small>
                  </span>
                  <span className={v.state} data-tone={tone}>
                    {word}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </Shell>
  )
}

export function NewMessage() {
  const router = useRouter()
  const cache = useQueryClient()
  const signedIn = useAuthStore((state) => state.isAuthenticated)
  const form = useRef<HTMLFormElement>(null)
  const [topic, setTopic] = useState<TicketCategory>('other')
  const [subject, setSubject] = useState('')
  const [words, setWords] = useState('')
  const [wrong, setWrong] = useState<Record<string, string>>({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  if (!signedIn) return <NoAccount title="Write to us" />
  const send = async (e: FormEvent) => {
    e.preventDefault()
    const errors: Record<string, string> = {}
    if (!subject.trim()) errors.subject = 'Say what it’s about in a few words'
    if (!words.trim()) errors.words = 'Tell us what happened'
    setWrong(errors)
    setError('')
    if (Object.keys(errors).length) {
      requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
      return
    }
    setBusy(true)
    try {
      const { ticket } = await supportService.create({ subject: subject.trim(), body: words.trim(), category: topic })
      void cache.invalidateQueries({ queryKey: LIST })
      router.push(`/support/${ticket._id}`)
    } catch (err) {
      setError(getApiErrorMessage(err, 'Your message didn’t send. Try again.'))
      setBusy(false)
    }
  }
  return (
    <Shell title="Write to us" back={['/support', 'Your messages']}>
      <form ref={form} className={s.form} style={{ maxWidth: 820 }} noValidate onSubmit={send}>
        <fieldset className={s.topics}>
          <legend>What do you need help with?</legend>
          {TOPICS.map(([key, name]) => (
            <label key={key}>
              <input type="radio" name="topic" checked={topic === key} onChange={() => setTopic(key)} />
              {name}
            </label>
          ))}
        </fieldset>
        <Field label="In a few words" maxLength={140} value={subject} error={wrong.subject} onChange={(e) => setSubject(e.target.value)} />
        <TextField label="What happened?" rows={8} maxLength={10_000} hint="Include dates, names or links if they help." value={words} error={wrong.words} onChange={(e) => setWords(e.target.value)} />
        {looksPrivate(`${subject} ${words}`) && <Private />}
        {error && (
          <p className={a.problem} role="alert">
            {error}
          </p>
        )}
        <Button type="submit" size="xl" variant="gold" isLoading={busy} style={{ justifySelf: 'start' }}>
          Send
        </Button>
      </form>
    </Shell>
  )
}

export function Thread({ id }: { id: string }) {
  const signedIn = useAuthStore((state) => state.isAuthenticated)
  const cache = useQueryClient()
  const key = ['support', id]
  const { data, isLoading, error, refetch } = useQuery({ queryKey: key, queryFn: () => supportService.get(id), enabled: signedIn, refetchInterval: 30_000 })
  const [words, setWords] = useState('')
  const reply = useMutation({
    mutationFn: () => supportService.reply(id, words.trim()),
    onSuccess: async () => {
      setWords('')
      await cache.invalidateQueries({ queryKey: ['support'] })
    },
  })
  if (!signedIn) return <NoAccount title="Your message" />
  if (isLoading) return <PageLoader label="Opening your message" />
  if (!data)
    return missing(error) || (error as { response?: { status?: number } })?.response?.status === 403 ? (
      <StatePage sign={<MessagesSquare size={64} />} title="This message isn’t here" actions={<Button as="link" href="/support" size="lg">Your messages</Button>}>
        The link may be wrong, or it belongs to another account.
      </StatePage>
    ) : (
      <Failed what="your message" retry={refetch} />
    )
  const { ticket: t } = data
  const [word, tone] = STATE[t.status] ?? STATE.open
  const lead: ReactNode = (
    <>
      <span className={v.state} data-tone={tone} style={{ marginRight: 18 }}>
        {word}
      </span>
      {topicName(t.category)}
    </>
  )
  return (
    <Shell title={<span style={{ fontSize: '0.72em', overflowWrap: 'anywhere' }}>{t.subject}</span>} lead={lead} back={['/support', 'Your messages']}>
      <ol className={s.thread} aria-live="polite">
        {data.messages
          // Notes between staff are never for the person who wrote in.
          .filter((m) => !m.internal)
          .map((m) => (
            <li key={m._id} data-mine={m.author_role === 'user' || undefined}>
              <header>
                <strong>{m.author_role === 'staff' ? 'Honest Need' : 'You'}</strong>
                <span>{new Date(m.created_at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</span>
              </header>
              <p>{m.body}</p>
              {m.ai_drafted && <small>Written with help from AI</small>}
            </li>
          ))}
      </ol>
      {t.status === 'closed' ? (
        <p className={st.none}>
          This conversation is closed.{' '}
          <Link className={a.link} href="/support/new">
            Write to us again
          </Link>{' '}
          if you need more help.
        </p>
      ) : (
        <form
          className={s.reply}
          onSubmit={(e) => {
            e.preventDefault()
            if (words.trim() && !reply.isPending) reply.mutate()
          }}
        >
          <TextField label="Your reply" rows={5} maxLength={10_000} value={words} onChange={(e) => setWords(e.target.value)} />
          {looksPrivate(words) && <Private />}
          {reply.isError && (
            <p className={a.problem} role="alert">
              {getApiErrorMessage(reply.error, 'Your reply didn’t send. It’s still here, so try again.')}
            </p>
          )}
          <Button type="submit" size="xl" isLoading={reply.isPending} disabled={!words.trim()} style={{ justifySelf: 'start' }}>
            Send reply
          </Button>
        </form>
      )}
    </Shell>
  )
}
