'use client'

import { useState } from 'react'
import { Copy, Mail, Printer } from 'lucide-react'
import { toast } from 'react-toastify'
import { useDeclineReference, useIssueReference, useMyAssignments, useMyReferences, usePublicReference, useReferenceRequests, useRequestReference, useSetReferenceVisibility } from '@/api/hooks/useVolunteerProgram'
import a from '@/components/account/account.module.css'
import { Field, SelectField, TextField } from '@/components/account/Field'
import { person } from '@/components/community/people'
import { Modal } from '@/components/Modal'
import Shell, { Failed } from '@/components/rewards/Shell'
import StatePage, { PageLoader } from '@/components/StatePage'
import { plural } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import type { VolunteerReferenceLetter } from '@/types/volunteer'
import { campaignRef } from './data'
import s from './volunteer.module.css'

const STATE = { requested: ['Waiting for an answer', 'wait'], issued: ['Written', 'good'], declined: ['Declined', 'bad'] } as const

/** Letters about a volunteer's work, asked for and written. */
export default function References() {
  const [tab, setTab] = useState<'mine' | 'asked'>('mine')
  const asked = useReferenceRequests({ limit: 50 })
  const waiting = asked.data?.letters.filter((l) => l.status === 'requested').length ?? 0
  return (
    <Shell title="References" lead="Ask the people you’ve helped to write about it. You can share the letter with employers and schools." back={['/volunteers', 'Volunteering']}>
      <div className={st.pills} style={{ marginBottom: 36 }}>
        <button type="button" aria-pressed={tab === 'mine'} onClick={() => setTab('mine')}>
          About you
        </button>
        <button type="button" aria-pressed={tab === 'asked'} onClick={() => setTab('asked')}>
          For you to write{waiting > 0 && ` (${waiting})`}
        </button>
      </div>
      {tab === 'mine' ? <Mine /> : asked.isLoading ? <PageLoader label="Finding requests" /> : asked.isError && !asked.data ? <Failed what="these requests" retry={asked.refetch} /> : <Asked letters={asked.data?.letters ?? []} />}
    </Shell>
  )
}

function Mine() {
  const { data, isLoading, isError, refetch } = useMyReferences({ limit: 50 })
  const jobs = useMyAssignments()
  const ask = useRequestReference()
  const share = useSetReferenceVisibility()
  const [who, setWho] = useState('')
  const [words, setWords] = useState('')
  if (isLoading || jobs.isLoading) return <PageLoader label="Finding your references" />
  if (isError && !data) return <Failed what="your references" retry={refetch} />
  // People whose jobs this volunteer finished can speak to their work.
  const people = new Map<string, { label: string; campaign?: string }>()
  for (const j of jobs.data?.assignments ?? []) {
    const by = person(j.creator_id, 'A campaign')
    const c = campaignRef(j.campaign_id)
    if (j.status === 'completed' && by.id && !people.has(by.id)) people.set(by.id, { label: `${by.name}, ${c.title}`, campaign: c.id })
  }
  const letters = data?.letters ?? []
  const copy = async (token: string) => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/volunteers/references/${token}`)
      toast.success('Link copied')
    } catch {
      toast.error('Your browser blocked copying. Open the letter and copy its address instead.')
    }
  }
  return (
    <div className={st.stack}>
      <section>
        <h2>Ask for a letter</h2>
        {people.size === 0 ? (
          <p className={st.none}>{jobs.isError ? 'We couldn’t load the jobs you’ve finished. Refresh the page to try again.' : 'Once you finish a job for a campaign, you can ask them for a letter here.'}</p>
        ) : (
          <form
            style={{ display: 'grid', gap: 22, maxWidth: 620, marginTop: 26 }}
            onSubmit={(e) => {
              e.preventDefault()
              if (!who || ask.isPending) return
              ask.mutate(
                { referrer_id: who, campaign_id: people.get(who)?.campaign, message: words.trim() || undefined },
                {
                  onSuccess: () => {
                    setWho('')
                    setWords('')
                  },
                }
              )
            }}
          >
            <SelectField label="Who should write it?" value={who} onChange={setWho} options={[['', 'Choose someone you helped'], ...[...people].map(([id, p]): [string, string] => [id, p.label])]} />
            <TextField label="A note to them (optional)" rows={3} maxLength={500} value={words} onChange={(e) => setWords(e.target.value)} />
            <Button type="submit" size="xl" variant="gold" disabled={!who} isLoading={ask.isPending} style={{ justifySelf: 'start' }}>
              Ask for a letter
            </Button>
          </form>
        )}
      </section>
      <section>
        <h2>Your letters</h2>
        {letters.length === 0 ? (
          <p className={st.none}>You don’t have any letters yet.</p>
        ) : (
          <ul className={s.jobs}>
            {letters.map((l) => (
              <li key={l._id} className={s.job}>
                <header>
                  <h2>{l.referrer_name || person(l.referrer_id).name}</h2>
                  <span className={s.state} data-tone={STATE[l.status][1]}>
                    {STATE[l.status][0]}
                  </span>
                </header>
                {(l.referrer_title || l.relationship) && <p className={s.from}>{[l.referrer_title, l.relationship].filter(Boolean).join('. ')}</p>}
                {l.status === 'issued' && <p className={s.words}>{l.body}</p>}
                {l.status === 'declined' && l.decline_reason && <p className={s.words}>{l.decline_reason}</p>}
                {l.status === 'issued' && (
                  <div className={s.acts}>
                    {l.is_public && l.public_token && (
                      <>
                        <Button size="lg" icon={Copy} onClick={() => copy(l.public_token!)}>
                          Copy link
                        </Button>
                        <Button as="link" href={`/volunteers/references/${l.public_token}`} size="lg" variant="secondary">
                          Open letter
                        </Button>
                      </>
                    )}
                    <Button size="lg" variant={l.is_public ? 'secondary' : 'primary'} isLoading={share.isPending && share.variables?.letterId === l._id} onClick={() => share.mutate({ letterId: l._id, isPublic: !l.is_public })}>
                      {l.is_public ? 'Stop sharing' : 'Get a link to share'}
                    </Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function Asked({ letters }: { letters: VolunteerReferenceLetter[] }) {
  if (letters.length === 0) return <p className={st.none}>Nobody has asked you for a letter yet.</p>
  return (
    <ul className={s.jobs}>
      {letters.map((l) => (
        <Write key={l._id} letter={l} />
      ))}
    </ul>
  )
}

function Write({ letter: l }: { letter: VolunteerReferenceLetter }) {
  const issue = useIssueReference()
  const decline = useDeclineReference()
  const [f, setF] = useState({ body: '', knew: '', title: '' })
  const [no, setNo] = useState(false)
  const [why, setWhy] = useState('')
  const [error, setError] = useState('')
  const typed = (key: keyof typeof f) => ({ value: f[key], onChange: (e: { target: { value: string } }) => setF((x) => ({ ...x, [key]: e.target.value })) })
  const who = person(l.volunteer_id, 'A volunteer')
  const { total_hours: hours = 0, rating = 0 } = l.snapshot ?? {}
  return (
    <li className={s.job}>
      <header>
        <h2>For {who.name}</h2>
        <span className={s.state} data-tone={STATE[l.status][1]}>
          {STATE[l.status][0]}
        </span>
      </header>
      <p className={s.from}>
        {plural(hours, 'approved hour')}
        {rating > 0 && `, rated ${rating.toFixed(1)} of 5`}
      </p>
      {l.request_message && <p className={s.words}>“{l.request_message}”</p>}
      {l.status === 'requested' && (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            if (f.body.trim().length < 20) return setError('Write at least a sentence or two')
            setError('')
            issue.mutate({ letter_id: l._id, body: f.body.trim(), relationship: f.knew.trim() || undefined, referrer_title: f.title.trim() || undefined })
          }}
        >
          <TextField label="Your letter" rows={7} error={error} hint="What did they do, and how did they do it?" {...typed('body')} />
          <Field label="How you know them (optional)" placeholder="They helped at our food drive" {...typed('knew')} />
          <Field label="Your title (optional)" placeholder="Director, Hope Foundation" {...typed('title')} />
          <div className={a.buttons}>
            <Button type="submit" size="lg" isLoading={issue.isPending}>
              Send letter
            </Button>
            <Button size="lg" variant="secondary" onClick={() => setNo(true)}>
              Decline
            </Button>
          </div>
        </form>
      )}
      {l.status === 'issued' && <p className={s.words}>{l.body}</p>}
      <Modal
        isOpen={no}
        onClose={() => setNo(false)}
        title="Decline this request?"
        footer={
          <>
            <Button size="lg" variant="secondary" onClick={() => setNo(false)}>
              Go back
            </Button>
            <Button size="lg" isLoading={decline.isPending} onClick={() => decline.mutate({ letterId: l._id, reason: why.trim() || undefined }, { onSuccess: () => setNo(false) })}>
              Decline
            </Button>
          </>
        }
      >
        <TextField label={`Tell ${who.name} why (optional)`} rows={3} maxLength={300} value={why} onChange={(e) => setWhy(e.target.value)} />
      </Modal>
    </li>
  )
}

const ROLE: Record<string, string> = { creator: 'Campaign organizer', business: 'Business owner', admin: 'Honest Need team' }

/** The page behind a shared link. Anyone holding the link can read it. */
export function Letter({ token }: { token: string }) {
  const { data, isLoading, error, refetch } = usePublicReference(token)
  if (isLoading) return <PageLoader label="Opening the letter" />
  const status = (error as { response?: { status?: number } } | null)?.response?.status
  if (error && !(status && status < 500)) return <Failed what="this letter" retry={refetch} />
  if (!data)
    return (
      <StatePage sign={<Mail size={64} />} title="This letter isn’t shared" actions={<Button as="link" href="/" size="lg">Go to Honest Need</Button>}>
        The person it’s about may have stopped sharing it, or the link is wrong.
      </StatePage>
    )
  const name = data.volunteer?.display_name || data.volunteer?.username
  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <div className={s.letter}>
          <article>
            <section>
              <h1>{name ? `A reference for ${name}` : 'A reference'}</h1>
              {data.issued_at && <p className={a.lead}>Written {new Date(data.issued_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>}
            </section>
            <section>
              <p className={s.words}>{data.body}</p>
            </section>
            <section>
              <p>
                <strong>{data.referrer_name}</strong>
                <br />
                <span className={a.soft}>{[data.referrer_title || ROLE[data.referrer_role], data.relationship].filter(Boolean).join('. ')}</span>
              </p>
              <dl>
                <div>
                  <dt>Approved hours</dt>
                  <dd>{data.snapshot?.total_hours ?? 0}</dd>
                </div>
                {!!data.snapshot?.rating && (
                  <div>
                    <dt>Rating</dt>
                    <dd>{data.snapshot.rating.toFixed(1)} of 5</dd>
                  </div>
                )}
                {!!data.snapshot?.proof_of_kindness_count && (
                  <div>
                    <dt>Proofs of kindness</dt>
                    <dd>{data.snapshot.proof_of_kindness_count}</dd>
                  </div>
                )}
              </dl>
            </section>
          </article>
          <div style={{ marginTop: 34, textAlign: 'center' }}>
            <Button size="lg" variant="secondary" icon={Printer} onClick={() => window.print()}>
              Print or save as PDF
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
