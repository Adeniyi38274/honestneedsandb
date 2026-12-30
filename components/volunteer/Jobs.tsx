'use client'

import { useState, type FormEvent, type ReactNode } from 'react'
import Link from 'next/link'
import { Star } from 'lucide-react'
import { useAcceptAssignment, useCompleteAssignment, useDeclineAssignment, useMyAssignments, useReviewAssignment, useSentAssignments } from '@/api/hooks/useVolunteerProgram'
import a from '@/components/account/account.module.css'
import { Field, TextField } from '@/components/account/Field'
import { person } from '@/components/community/people'
import { Modal } from '@/components/Modal'
import Shell, { Failed, SignIn } from '@/components/rewards/Shell'
import { PageLoader } from '@/components/StatePage'
import { plural } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import { MessageButton } from '@/features/messaging'
import { useAuthStore } from '@/store/authStore'
import type { AssignmentInboxItem, AssignmentStatus, SentAssignment } from '@/types/volunteer'
import { JOB, OPEN_JOBS, campaignRef, dateOnly } from './data'
import s from './volunteer.module.css'

const TONE: Record<AssignmentStatus, string> = { requested: 'wait', accepted: 'good', in_progress: 'good', completed: 'good', cancelled: '', rejected: 'bad' }
/** The API only opens a conversation once the volunteer has said yes. */
const CAN_TALK: AssignmentStatus[] = ['accepted', 'in_progress', 'completed']
type Tab = 'open' | 'done' | 'all'
const TABS: [Tab, string][] = [
  ['open', 'Open'],
  ['done', 'Done'],
  ['all', 'All'],
]
const within = <T extends { status: AssignmentStatus }>(rows: T[], tab: Tab) => (tab === 'all' ? rows : rows.filter((r) => (tab === 'open' ? OPEN_JOBS.includes(r.status) : r.status === 'completed')))

function Pills({ tab, onTab }: { tab: Tab; onTab: (t: Tab) => void }) {
  return (
    <div className={st.pills}>
      {TABS.map(([id, name]) => (
        <button key={id} type="button" aria-pressed={tab === id} onClick={() => onTab(id)}>
          {name}
        </button>
      ))}
    </div>
  )
}

function Slip({ job, from, fresh, children }: { job: AssignmentInboxItem | SentAssignment; from: ReactNode; fresh?: boolean; children?: ReactNode }) {
  const campaign = campaignRef(job.campaign_id)
  return (
    <li className={s.job} data-new={fresh || undefined}>
      <header>
        <h2>{job.title}</h2>
        <span className={s.state} data-tone={TONE[job.status]}>
          {JOB[job.status]}
        </span>
      </header>
      <p className={s.from}>
        {from}, for {campaign.id ? <Link href={`/campaigns/${campaign.id}`}>{campaign.title}</Link> : campaign.title}
      </p>
      {job.description && <p className={s.words}>{job.description}</p>}
      <dl>
        <div>
          <dt>{job.status === 'completed' ? 'Time given' : 'Time needed'}</dt>
          <dd>{job.status === 'completed' ? plural(job.actual_hours ?? 0, 'hour') : `About ${plural(job.estimated_hours, 'hour')}`}</dd>
        </div>
        <div>
          <dt>When</dt>
          <dd>
            {dateOnly(job.start_date)} to {dateOnly(job.deadline)}
          </dd>
        </div>
        {job.required_skills?.length > 0 && (
          <div>
            <dt>Useful skills</dt>
            <dd>{job.required_skills.join(', ')}</dd>
          </div>
        )}
      </dl>
      {job.status === 'rejected' && job.rejection_reason && <p className={s.words}>Reason: {job.rejection_reason}</p>}
      {job.status === 'completed' && !!job.review?.rating && (
        <p className={s.words}>
          Rated {job.review.rating} of 5{job.review.comment && `: “${job.review.comment}”`}
        </p>
      )}
      {children}
    </li>
  )
}

/** Jobs campaigns have asked this volunteer to do. */
export function Invitations() {
  const signedIn = useAuthStore((state) => state.isAuthenticated)
  const { data, isLoading, isError, refetch } = useMyAssignments(undefined, signedIn)
  const [tab, setTab] = useState<Tab>('open')
  const [no, setNo] = useState<AssignmentInboxItem | null>(null)
  const [why, setWhy] = useState('')
  const accept = useAcceptAssignment()
  const decline = useDeclineAssignment()
  const vid = data?.volunteer_id
  if (isError && !data) return <Failed what="your invitations" retry={refetch} />
  const rows = within(data?.assignments ?? [], tab)
  return (
    <Shell title="Your invitations" lead="Say yes to the jobs you can do. When you’re finished, tell us how long it took." back={['/volunteers', 'Volunteering']}>
      {!signedIn ? (
        <SignIn>Log in to see who has asked for your help.</SignIn>
      ) : isLoading ? (
        <PageLoader label="Finding your invitations" />
      ) : !vid ? (
        <>
          <p className={a.lead}>People can invite you once you have a volunteer profile.</p>
          <Button as="link" href="/volunteers/profile" size="lg" variant="gold" style={{ marginTop: 22 }}>
            Become a volunteer
          </Button>
        </>
      ) : (
        <>
          <Pills tab={tab} onTab={setTab} />
          {rows.length === 0 ? (
            <p className={st.none}>{tab === 'done' ? 'Jobs you finish will be listed here.' : 'Nobody has asked for your help yet. A fuller profile makes it more likely.'}</p>
          ) : (
            <ul className={s.jobs}>
              {rows.map((job) => {
                const by = person(job.creator_id, 'A campaign')
                const busy = accept.isPending && accept.variables?.assignmentId === job._id
                return (
                  <Slip key={job._id} job={job} from={`From ${by.name}`} fresh={job.status === 'requested'}>
                    {job.status === 'requested' && (
                      <div className={s.acts}>
                        <Button size="lg" isLoading={busy} onClick={() => accept.mutate({ volunteerId: vid, assignmentId: job._id })}>
                          I’ll do it
                        </Button>
                        <Button
                          size="lg"
                          variant="secondary"
                          onClick={() => {
                            setWhy('')
                            setNo(job)
                          }}
                        >
                          I can’t
                        </Button>
                      </div>
                    )}
                    {CAN_TALK.includes(job.status) && <Finish job={job} volunteerId={vid} by={by} />}
                  </Slip>
                )
              })}
            </ul>
          )}
        </>
      )}
      <Modal
        isOpen={!!no}
        onClose={() => setNo(null)}
        title="Say no to this one?"
        footer={
          <>
            <Button size="lg" variant="secondary" onClick={() => setNo(null)}>
              Go back
            </Button>
            <Button size="lg" isLoading={decline.isPending} onClick={() => no && vid && decline.mutate({ volunteerId: vid, assignmentId: no._id, reason: why.trim() || undefined }, { onSuccess: () => setNo(null) })}>
              Decline
            </Button>
          </>
        }
      >
        <TextField label="Tell them why (optional)" rows={3} maxLength={300} value={why} onChange={(e) => setWhy(e.target.value)} />
      </Modal>
    </Shell>
  )
}

function Finish({ job, volunteerId, by }: { job: AssignmentInboxItem; volunteerId: string; by: ReturnType<typeof person> }) {
  const complete = useCompleteAssignment()
  const [open, setOpen] = useState(false)
  const [hours, setHours] = useState(String(job.estimated_hours || 1))
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')
  const save = (e: FormEvent) => {
    e.preventDefault()
    const n = Number(hours)
    if (!(n >= 0.25 && n <= 300)) return setError('Enter a number of hours, up to 300')
    setError('')
    complete.mutate({ volunteerId, assignmentId: job._id, hours: n, notes: notes.trim() || undefined }, { onSuccess: () => setOpen(false) })
  }
  return (
    <>
      <div className={s.acts}>
        {job.status !== 'completed' && !open && (
          <Button size="lg" onClick={() => setOpen(true)}>
            It’s done
          </Button>
        )}
        {by.id && <MessageButton recipientId={by.id} recipientName={by.name} contextType="volunteer" campaignId={campaignRef(job.campaign_id).id ?? null} subject={job.title} label={`Message ${by.name}`} />}
      </div>
      {open && job.status !== 'completed' && (
        <form noValidate onSubmit={save}>
          <Field label="How many hours did it take?" hint="They’ll check this, then it counts toward your level." type="number" inputMode="decimal" min={0.5} max={300} step={0.5} value={hours} error={error} onChange={(e) => setHours(e.target.value)} />
          <TextField label="What did you do? (optional)" rows={3} maxLength={1000} value={notes} onChange={(e) => setNotes(e.target.value)} />
          <div className={a.buttons}>
            <Button type="submit" size="lg" isLoading={complete.isPending}>
              Finish the job
            </Button>
            <Button size="lg" variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
          </div>
        </form>
      )}
    </>
  )
}

/** Volunteers this person has invited, and a place to thank them. */
export function Sent() {
  const signedIn = useAuthStore((state) => state.isAuthenticated)
  const { data, isLoading, isError, refetch } = useSentAssignments(undefined, signedIn)
  const [tab, setTab] = useState<Tab>('all')
  if (isError && !data) return <Failed what="your invitations" retry={refetch} />
  const all = data?.assignments ?? []
  const rows = within(all, tab)
  const toRate = all.filter((j) => j.status === 'completed' && !j.review?.rating).length
  return (
    <Shell title="Invitations you’ve sent" lead={toRate > 0 ? `${plural(toRate, 'volunteer')} finished a job for you. A review helps them get the next one.` : 'See who said yes, talk to them, and review their work when it’s done.'} back={['/volunteers', 'Volunteering']}>
      {!signedIn ? (
        <SignIn>Log in to see the volunteers you’ve invited.</SignIn>
      ) : isLoading ? (
        <PageLoader label="Finding your invitations" />
      ) : (
        <>
          <div className={st.headRow}>
            <Pills tab={tab} onTab={setTab} />
            <Button as="link" href="/volunteers/directory" size="lg" variant="secondary">
              Invite someone
            </Button>
          </div>
          {rows.length === 0 ? (
            <p className={st.none}>{all.length ? 'Nothing here right now.' : 'You haven’t invited anyone yet.'}</p>
          ) : (
            <ul className={s.jobs}>
              {rows.map((job) => {
                const v = typeof job.volunteer_id === 'object' ? job.volunteer_id : null
                const profile = v?._id ?? (typeof job.volunteer_id === 'string' ? job.volunteer_id : null)
                const who = person(v?.user_id, 'A volunteer')
                return (
                  <Slip key={job._id} job={job} from={profile ? <Link href={`/volunteers/${profile}`}>{who.name}</Link> : who.name}>
                    {CAN_TALK.includes(job.status) && who.id && (
                      <div className={s.acts}>
                        <MessageButton recipientId={who.id} recipientName={who.name} contextType="volunteer" campaignId={campaignRef(job.campaign_id).id ?? null} subject={job.title} label={`Message ${who.name}`} />
                      </div>
                    )}
                    {job.status === 'completed' && !job.review?.rating && profile && <Review job={job} volunteerId={profile} name={who.name} />}
                  </Slip>
                )
              })}
            </ul>
          )}
        </>
      )}
    </Shell>
  )
}

function Review({ job, volunteerId, name }: { job: SentAssignment; volunteerId: string; name: string }) {
  const review = useReviewAssignment()
  const [stars, setStars] = useState(0)
  const [words, setWords] = useState('')
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (stars) review.mutate({ volunteerId, assignmentId: job._id, rating: stars, comment: words.trim() || undefined })
      }}
    >
      <fieldset className={s.rate}>
        <legend style={{ padding: '0 0 6px 8px', fontWeight: 600 }}>How was {name}?</legend>
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} data-on={n <= stars || undefined}>
            <input type="radio" name={`rate-${job._id}`} checked={stars === n} onChange={() => setStars(n)} aria-label={plural(n, 'star')} />
            <Star aria-hidden />
          </label>
        ))}
      </fieldset>
      {stars > 0 && (
        <>
          <TextField label="Say a little more (optional)" rows={3} maxLength={500} value={words} onChange={(e) => setWords(e.target.value)} />
          <Button type="submit" size="lg" isLoading={review.isPending} style={{ justifySelf: 'start' }}>
            Save review
          </Button>
        </>
      )}
    </form>
  )
}
