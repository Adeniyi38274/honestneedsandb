'use client'

import { useRef, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { ArrowLeft, UserRound } from 'lucide-react'
import { toast } from 'react-toastify'
import { useApplication, useCompleteApplication, useOpportunity, useOpportunityApplications, useReviewApplication } from '@/api/hooks/useBusiness'
import a from '@/components/account/account.module.css'
import { Field, TextField } from '@/components/account/Field'
import { useScrollProgress } from '@/components/landing/useScrollProgress'
import { Modal } from '@/components/Modal'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import Shell, { Failed } from '@/components/rewards/Shell'
import StatePage, { PageLoader } from '@/components/StatePage'
import { plural, when } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import v from '@/components/volunteer/volunteer.module.css'
import { MessageButton } from '@/features/messaging'
import { getApiErrorMessage } from '@/lib/api'
import type { ApplicationAnswer, VolunteerApplication } from '@/types/business'
import { APPLIED, missing, volunteerOf } from './data'
import Pic from './Pic'
import s from './business.module.css'

type Choice = { app: VolunteerApplication; yes: boolean }
const DESK = '/business/dashboard?tab=jobs'

/** Say yes or no to one person, with a note if it helps. */
function Decide({ choice, onClose }: { choice: Choice; onClose: () => void }) {
  const review = useReviewApplication()
  const [note, setNote] = useState('')
  const { name } = volunteerOf(choice.app)
  const send = () =>
    review.mutate(
      { applicationId: choice.app._id, decision: choice.yes ? 'accept' : 'reject', note: note.trim() || undefined },
      {
        onSuccess: () => {
          toast.success(choice.yes ? `${name} is in` : 'We’ve let them know')
          onClose()
        },
        onError: (e) => toast.error(getApiErrorMessage(e, 'That didn’t save. Try again.')),
      }
    )
  return (
    <Modal
      isOpen
      onClose={onClose}
      title={choice.yes ? `Say yes to ${name}?` : `Turn ${name} down?`}
      footer={
        <>
          <Button size="lg" variant="secondary" onClick={onClose}>
            Not yet
          </Button>
          <Button size="lg" variant={choice.yes ? 'primary' : 'danger'} isLoading={review.isPending} onClick={send}>
            {choice.yes ? 'Say yes' : 'Turn down'}
          </Button>
        </>
      }
    >
      <div style={{ display: 'grid', gap: 18, fontSize: 18 }}>
        <p style={{ margin: 0 }}>{choice.yes ? 'They’ll take one of the places, and you can message each other.' : 'This can’t be undone.'}</p>
        <TextField label="A note to them (optional)" hint="They can read this." rows={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
    </Modal>
  )
}

const FILTERS: [string, string][] = [
  ['', 'All'],
  ['pending', 'Waiting'],
  ['accepted', 'Said yes'],
  ['completed', 'Finished'],
  ['rejected', 'Turned down'],
]

export function Applicants({ id }: { id: string }) {
  return (
    <ProtectedRoute>
      <People id={id} />
    </ProtectedRoute>
  )
}
function People({ id }: { id: string }) {
  const job = useOpportunity(id)
  const [show, setShow] = useState('')
  const { data, isLoading, isError, error, refetch } = useOpportunityApplications(id, { limit: 100 })
  const [choice, setChoice] = useState<Choice | null>(null)
  const all = data?.applications ?? []
  const rows = all.filter((x) => !show || x.status === show)
  if (isError && !data) return missing(error) || (error as { response?: { status?: number } })?.response?.status === 403 ? <NotYours /> : <Failed what="the applications" retry={refetch} />
  return (
    <Shell
      title="Who applied"
      lead={
        job.data && (
          <>
            For{' '}
            <Link className={a.link} href={`/opportunities/${id}`}>
              {job.data.title}
            </Link>
            , with {job.data.slots_filled} of {plural(job.data.slots_available, 'place')} taken
          </>
        )
      }
      back={[DESK, 'Your jobs']}
    >
      {isLoading ? (
        <PageLoader label="Finding applications" />
      ) : all.length === 0 ? (
        <p className={st.none}>Nobody has applied yet. We’ll tell you when someone does.</p>
      ) : (
        <>
          <div className={st.pills}>
            {FILTERS.map(([value, label]) => {
              const n = value ? all.filter((x) => x.status === value).length : all.length
              return value && !n ? null : (
                <button key={label} type="button" aria-pressed={show === value} onClick={() => setShow(value)}>
                  {label} ({n})
                </button>
              )
            })}
          </div>
          <ul className={v.jobs}>
            {rows.map((x) => {
              const person = volunteerOf(x)
              return (
                <li key={x._id} className={v.job}>
                  <header>
                    <h2>
                      <Link href={`/business/applications/${x._id}`}>{person.name}</Link>
                    </h2>
                    <span className={v.state} data-tone={APPLIED[x.status]?.[1]}>
                      {APPLIED[x.status]?.[0]}
                    </span>
                  </header>
                  <p className={v.from}>Applied {when(x.created_at)}</p>
                  {x.message && (
                    <p className={v.words} style={{ display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {x.message}
                    </p>
                  )}
                  {x.relevant_skills?.length > 0 && (
                    <ul className={v.skills} style={{ marginTop: 16 }}>
                      {x.relevant_skills.slice(0, 6).map((skill) => (
                        <li key={skill}>{skill}</li>
                      ))}
                    </ul>
                  )}
                  <div className={v.acts}>
                    <Button as="link" size="lg" variant="secondary" href={`/business/applications/${x._id}`} aria-label={`Read ${person.name}’s application`}>
                      Read it all
                    </Button>
                    {x.status === 'pending' && (
                      <>
                        <Button size="lg" onClick={() => setChoice({ app: x, yes: true })}>
                          Say yes
                        </Button>
                        <Button size="lg" variant="ghost" onClick={() => setChoice({ app: x, yes: false })}>
                          Turn down
                        </Button>
                      </>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        </>
      )}
      {choice && <Decide choice={choice} onClose={() => setChoice(null)} />}
    </Shell>
  )
}

const NotYours = () => (
  <StatePage sign={<UserRound size={64} />} title="This application isn’t here" actions={<Button as="link" href={DESK} size="lg">Your jobs</Button>}>
    It may have been withdrawn, or it belongs to another business.
  </StatePage>
)
const said = (x: ApplicationAnswer['value']) => (typeof x === 'boolean' ? (x ? 'Yes' : 'No') : Array.isArray(x) ? x.join(', ') : String(x ?? ''))

export function Applicant({ id }: { id: string }) {
  return (
    <ProtectedRoute>
      <One id={id} />
    </ProtectedRoute>
  )
}
function One({ id }: { id: string }) {
  const swing = useRef<HTMLDivElement>(null)
  useScrollProgress(swing, (p) => swing.current?.style.setProperty('--p', p.toFixed(3)), { start: (h) => h * 0.8, end: () => 0, calm: 0.5 })
  const { data: x, isLoading, error, refetch } = useApplication(id)
  const complete = useCompleteApplication()
  const [choice, setChoice] = useState<Choice | null>(null)
  const [hours, setHours] = useState('')
  const [wrong, setWrong] = useState('')
  if (isLoading) return <PageLoader label="Loading this application" />
  if (!x) return error && !missing(error) && (error as { response?: { status?: number } }).response?.status !== 403 ? <Failed what="this application" retry={refetch} /> : <NotYours />
  const person = volunteerOf(x)
  const job = x.opportunity_id && typeof x.opportunity_id === 'object' ? x.opportunity_id : null
  const answers = [
    ['Why they want to help', x.message],
    ['Useful skills', x.relevant_skills?.join(', ')],
    ...(x.application_answers ?? []).map((q) => [q.label || q.key.replace(/_/g, ' '), said(q.value)]),
    ['Your note to them', x.decision_note],
    ['Hours given', x.status === 'completed' && x.hours_logged ? String(x.hours_logged) : ''],
  ].filter((row): row is [string, string] => !!row[1])

  const finish = (e: FormEvent) => {
    e.preventDefault()
    const n = Number(hours)
    if (!(n > 0 && n <= 300)) return setWrong('Enter how many hours they gave, up to 300')
    setWrong('')
    complete.mutate(
      { applicationId: id, hours: n },
      { onSuccess: () => toast.success(`${plural(n, 'hour')} added for ${person.name}`), onError: (err) => setWrong(getApiErrorMessage(err, 'That didn’t save. Try again.')) }
    )
  }

  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <Link href={job ? `/business/opportunities/${job._id}/applications` : DESK} className={st.back}>
          <ArrowLeft size={20} aria-hidden /> {job ? 'Everyone who applied' : 'Your jobs'}
        </Link>
        <header className={v.lead}>
          <div>
            <h1 style={{ fontSize: 'clamp(42px, 6.4vw, 84px)' }}>{person.name}</h1>
            <p className={a.lead}>
              {job ? `Applied for “${job.title}” ` : 'Applied '}
              {when(x.created_at)}
            </p>
            <p style={{ marginTop: 14 }}>
              <span className={v.state} data-tone={APPLIED[x.status]?.[1]}>
                {APPLIED[x.status]?.[0]}
              </span>
            </p>
            <div className={a.buttons} style={{ marginTop: 28 }}>
              {x.status === 'pending' && (
                <>
                  <Button size="xl" onClick={() => setChoice({ app: x, yes: true })}>
                    Say yes
                  </Button>
                  <Button size="xl" variant="secondary" onClick={() => setChoice({ app: x, yes: false })}>
                    Turn down
                  </Button>
                </>
              )}
              {(x.status === 'accepted' || x.status === 'completed') && person.id && <MessageButton recipientId={person.id} recipientName={person.name} contextType="volunteer" label="Message" subject={job?.title ?? 'Volunteer job'} />}
            </div>
          </div>
          <div ref={swing} className={v.hang} aria-hidden="true">
            <div className={v.badge}>
              <div>
                <span className={v.portrait}>
                  <Pic src={person.photo}>{person.name.charAt(0).toUpperCase()}</Pic>
                </span>
                <strong>{person.name}</strong>
                <small>{x.status === 'accepted' || x.status === 'completed' ? 'Volunteer' : 'Applying to help'}</small>
              </div>
            </div>
          </div>
        </header>
        <div className={s.about}>
          <section>
            <h2>Their application</h2>
            {answers.length ? (
              <ul className={a.rows} style={{ marginTop: 0 }}>
                {answers.map(([q, text]) => (
                  <li key={q} className={a.row}>
                    <span style={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>
                      <small>{q}</small>
                      {text}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={a.soft}>They didn’t add any details.</p>
            )}
          </section>
          <section>
            <h2>How to reach them</h2>
            {x.contact_email || x.contact_phone ? (
              <ul className={a.rows} style={{ marginTop: 0 }}>
                {x.contact_email && (
                  <li>
                    <a className={a.row} href={`mailto:${x.contact_email}`}>
                      <span style={{ overflowWrap: 'anywhere' }}>
                        <small>Email</small>
                        {x.contact_email}
                      </span>
                    </a>
                  </li>
                )}
                {x.contact_phone && (
                  <li>
                    <a className={a.row} href={`tel:${x.contact_phone.replace(/[^\d+]/g, '')}`}>
                      <span>
                        <small>Phone</small>
                        {x.contact_phone}
                      </span>
                    </a>
                  </li>
                )}
              </ul>
            ) : (
              <p className={a.soft}>They didn’t leave an email or phone number.</p>
            )}
            {x.status === 'accepted' && (
              <form className={a.form} noValidate onSubmit={finish} style={{ marginTop: 44 }}>
                <h2 style={{ margin: 0 }}>All done?</h2>
                <p className={a.soft}>Add the hours they gave. It counts toward their volunteer record.</p>
                <Field label="Hours" type="number" inputMode="decimal" min={0.5} step={0.5} value={hours} error={wrong} onChange={(e) => setHours(e.target.value)} />
                <Button type="submit" size="xl" isLoading={complete.isPending} style={{ justifySelf: 'start' }}>
                  Finish the job
                </Button>
              </form>
            )}
          </section>
        </div>
      </div>
      {choice && <Decide choice={choice} onClose={() => setChoice(null)} />}
    </div>
  )
}
