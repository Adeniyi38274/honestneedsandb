'use client'

import { useDeferredValue, useRef, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { ArrowLeft, HandHeart } from 'lucide-react'
import { useMyApplications, useOpportunity, useOpportunityBrowse, useOwnBusinessProfile, useWithdrawApplication } from '@/api/hooks/useBusiness'
import a from '@/components/account/account.module.css'
import { Field, SelectField, Switch } from '@/components/account/Field'
import { useScrollProgress } from '@/components/landing/useScrollProgress'
import { Modal } from '@/components/Modal'
import Shell, { Failed, SignIn } from '@/components/rewards/Shell'
import StatePage, { PageLoader } from '@/components/StatePage'
import { Pages } from '@/components/studio/Boosts'
import { plural, when } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import { getApiErrorMessage } from '@/lib/api'
import { useAuthStore } from '@/store/authStore'
import type { VolunteerApplication, VolunteerOpportunity } from '@/types/business'
import { toast } from 'react-toastify'
import { WORK, canJoin, dateOnly, noProfile, placeOf, placesLeft } from './data'
import s from './volunteer.module.css'

const time = (o: VolunteerOpportunity) => {
  const { hours_per_week: h, duration_weeks: w } = o.time_commitment ?? {}
  return [h && `${plural(h, 'hour')} a week`, w && `for ${plural(w, 'week')}`].filter(Boolean).join(' ')
}
const left = (o: VolunteerOpportunity) => (o.status !== 'open' ? 'Closed' : placesLeft(o) ? `${plural(placesLeft(o), 'place')} left` : 'Full')

/** Volunteer jobs posted by local businesses and groups. */
export function Opportunities() {
  const signedIn = useAuthStore((state) => state.isAuthenticated)
  const [text, setText] = useState('')
  const [kind, setKind] = useState('')
  const [remote, setRemote] = useState(false)
  const [page, setPage] = useState(1)
  const q = useDeferredValue(text.trim())
  const { data, isLoading, isError, refetch, isPlaceholderData } = useOpportunityBrowse({ page, limit: 12, q: q || undefined, category: kind || undefined, is_remote: remote || undefined })
  return (
    <Shell title="Volunteer near you" lead="Local businesses and groups are looking for people. Find something that suits your week." back={['/volunteers', 'Volunteering']}>
      <form className={s.filters} role="search" onSubmit={(e) => e.preventDefault()} style={{ alignItems: 'end' }}>
        <div data-wide="">
          <Field
            label="Search"
            type="search"
            value={text}
            onChange={(e) => {
              setText(e.target.value)
              setPage(1)
            }}
          />
        </div>
        <div data-wide="">
          <SelectField
            label="Kind of work"
            value={kind}
            onChange={(v) => {
              setKind(v)
              setPage(1)
            }}
            options={[['', 'Any'], ...Object.entries(WORK)]}
          />
        </div>
        <div data-wide="">
          <Switch
            label="From home only"
            checked={remote}
            onChange={(on) => {
              setRemote(on)
              setPage(1)
            }}
          />
        </div>
      </form>
      {signedIn && (
        <p>
          <Link className={a.link} href="/opportunities/applied">
            See where you’ve applied
          </Link>
        </p>
      )}
      {isLoading ? (
        <PageLoader label="Finding volunteer jobs" />
      ) : isError && !data ? (
        <Failed what="the volunteer jobs" retry={refetch} />
      ) : !data?.opportunities.length ? (
        <p className={st.none}>{q || kind || remote ? 'Nothing matches that. Try a wider search.' : 'Nobody is looking for volunteers right now. Check back soon.'}</p>
      ) : (
        <>
          <ul className={s.jobs} style={isPlaceholderData ? { opacity: 0.5 } : undefined}>
            {data.opportunities.map((o) => (
              <li key={o.id} className={s.job}>
                <header>
                  <h2>
                    <Link href={`/opportunities/${o.id}`}>{o.title}</Link>
                  </h2>
                  <span className={s.state} data-tone={canJoin(o) ? 'good' : ''}>
                    {left(o)}
                  </span>
                </header>
                {o.business?.business_name && <p className={s.from}>{o.business.business_name}</p>}
                <p className={s.words} style={{ display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  {o.description}
                </p>
                <dl>
                  <div>
                    <dt>Where</dt>
                    <dd>{placeOf(o)}</dd>
                  </div>
                  <div>
                    <dt>Work</dt>
                    <dd>{WORK[o.category] ?? WORK.other}</dd>
                  </div>
                  {time(o) && (
                    <div>
                      <dt>Time</dt>
                      <dd>{time(o)}</dd>
                    </div>
                  )}
                  {o.end_date && (
                    <div>
                      <dt>Apply by</dt>
                      <dd>{dateOnly(o.end_date)}</dd>
                    </div>
                  )}
                </dl>
                <div className={s.acts}>
                  <Button as="link" href={`/opportunities/${o.id}`} size="lg" variant={canJoin(o) ? 'primary' : 'secondary'} aria-label={`About ${o.title}`}>
                    See the job
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          {data.pagination.totalPages > 1 && <Pages page={page} pages={data.pagination.totalPages} onPage={setPage} />}
        </>
      )}
    </Shell>
  )
}

export const NoJob = () => (
  <StatePage sign={<HandHeart size={64} />} title="This job isn’t here any more" actions={<Button as="link" href="/opportunities" size="lg">See other jobs</Button>}>
    It may have been filled or taken down.
  </StatePage>
)

export function Opportunity({ id }: { id: string }) {
  const signedIn = useAuthStore((state) => state.isAuthenticated)
  const { data: o, isLoading, error, refetch } = useOpportunity(id)
  const own = useOwnBusinessProfile(signedIn)
  if (isLoading) return <PageLoader label="Loading this job" />
  if (error && !o && !noProfile(error)) return <Failed what="this job" retry={refetch} />
  if (!o) return <NoJob />
  const mine = !!own.data && [o.business_id, o.business?._id].includes(own.data.id)
  const rows = [
    ['Where', o.is_remote ? 'From home' : [o.location?.address, o.location?.city, o.location?.state, o.location?.country].filter(Boolean).join(', ') || 'In person'],
    ['Time', time(o)],
    ['Schedule', o.time_commitment?.schedule_notes],
    ['Starts', dateOnly(o.start_date)],
    ['Apply by', dateOnly(o.end_date)],
    ['Useful skills', o.skills_required?.join(', ')],
  ].filter(([, v]) => v)
  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <Link href="/opportunities" className={st.back}>
          <ArrowLeft size={20} aria-hidden /> All volunteer jobs
        </Link>
        <header className={s.lead}>
          <div>
            <h1 style={{ fontSize: 'clamp(40px, 5.6vw, 76px)' }}>{o.title}</h1>
            <p className={a.lead}>
              {WORK[o.category] ?? WORK.other}
              {o.business?.business_name && (
                <>
                  {' with '}
                  <Link className={a.link} href={`/business/${o.business.slug || o.business._id}`}>
                    {o.business.business_name}
                  </Link>
                  {o.business.is_verified && ', a verified business'}
                </>
              )}
            </p>
            <div className={a.buttons} style={{ marginTop: 28 }}>
              {mine ? (
                <Button as="link" href={`/business/opportunities/${id}/applications`} size="xl">
                  See who applied ({o.applications_count ?? 0})
                </Button>
              ) : canJoin(o) ? (
                <Button as="link" href={signedIn ? `/opportunities/${id}/apply` : `/login?redirect=${encodeURIComponent(`/opportunities/${id}/apply`)}`} size="xl" variant="gold">
                  Apply
                </Button>
              ) : (
                <p className={a.problem} style={{ background: 'var(--paper)', color: 'var(--ink)' }}>
                  {o.is_full ? 'Every place has been taken.' : 'This job has closed.'}
                </p>
              )}
            </div>
          </div>
          <Seats job={o} />
        </header>
        <div className={s.two}>
          <section>
            <h2>The job</h2>
            <p className={s.words}>{o.description}</p>
          </section>
          <section>
            <h2>The details</h2>
            <ul className={a.rows} style={{ marginTop: 0 }}>
              {rows.map(([label, value]) => (
                <li key={label} className={a.row}>
                  <span>
                    <small>{label}</small>
                    {value}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  )
}

/** A block for every place. The tall green ones are taken. */
function Seats({ job }: { job: VolunteerOpportunity }) {
  const ref = useRef<HTMLDivElement>(null)
  useScrollProgress(ref, (p) => ref.current?.style.setProperty('--p', p.toFixed(3)), { start: (h) => h * 0.8, end: () => 0, calm: 0.4 })
  // Past 24 the blocks stand for a share of the places instead of one each.
  const n = Math.max(1, Math.min(24, job.slots_available || 1))
  const taken = job.status !== 'open' ? n : Math.round((Math.min(job.slots_filled, job.slots_available) / Math.max(1, job.slots_available)) * n)
  const cols = Math.ceil(Math.sqrt(n * 1.3))
  return (
    <figure style={{ margin: 0 }}>
      <div ref={ref} className={s.seats} aria-hidden="true">
        <ul style={{ '--cols': cols } as CSSProperties}>
          {Array.from({ length: n }, (_, i) => (
            <li key={i} data-taken={i < taken || undefined}>
              <i />
              <i />
              <i />
              <i />
            </li>
          ))}
        </ul>
      </div>
      <figcaption style={{ textAlign: 'center' }}>{job.status === 'open' ? `${job.slots_filled} of ${plural(job.slots_available, 'place')} taken` : 'Closed'}</figcaption>
    </figure>
  )
}

const ANSWER: Record<VolunteerApplication['status'], [string, string]> = {
  pending: ['Waiting for an answer', 'wait'],
  accepted: ['You’re in', 'good'],
  rejected: ['Not this time', 'bad'],
  withdrawn: ['Withdrawn', ''],
  completed: ['Done', 'good'],
}

/** Every job this person has applied for. */
export function Applied() {
  const signedIn = useAuthStore((state) => state.isAuthenticated)
  const [page, setPage] = useState(1)
  const { data, isLoading, isError, refetch } = useMyApplications({ page, limit: 20 }, signedIn)
  const withdraw = useWithdrawApplication()
  const [out, setOut] = useState<VolunteerApplication | null>(null)
  if (isError && !data) return <Failed what="your applications" retry={refetch} />
  const jobOf = (x: VolunteerApplication) => (x.opportunity_id && typeof x.opportunity_id === 'object' ? { id: x.opportunity_id._id, title: x.opportunity_id.title } : { id: x.opportunity_id as string, title: 'A volunteer job' })
  return (
    <Shell title="Your applications" lead="We’ll tell you here, and in your notifications, when someone answers." back={['/opportunities', 'Volunteer jobs']}>
      {!signedIn ? (
        <SignIn>Log in to see where you’ve applied.</SignIn>
      ) : isLoading ? (
        <PageLoader label="Finding your applications" />
      ) : !data?.applications.length ? (
        <>
          <p className={a.lead}>You haven’t applied for anything yet.</p>
          <Button as="link" href="/opportunities" size="lg" variant="gold" style={{ marginTop: 22 }}>
            Find a volunteer job
          </Button>
        </>
      ) : (
        <>
          <ul className={s.jobs}>
            {data.applications.map((x) => {
              const job = jobOf(x)
              const business = x.business_id && typeof x.business_id === 'object' ? x.business_id : null
              return (
                <li key={x._id} className={s.job}>
                  <header>
                    <h2>
                      <Link href={`/opportunities/${job.id}`}>{job.title}</Link>
                    </h2>
                    <span className={s.state} data-tone={ANSWER[x.status][1]}>
                      {ANSWER[x.status][0]}
                    </span>
                  </header>
                  <p className={s.from}>
                    {business && <Link href={`/business/${business.slug || business._id}`}>{business.business_name}</Link>}
                    {business ? ', applied ' : 'Applied '}
                    {when(x.created_at)}
                  </p>
                  {x.decision_note && <p className={s.words}>Their note: {x.decision_note}</p>}
                  {x.status === 'completed' && x.hours_logged > 0 && <p className={s.words}>You gave {plural(x.hours_logged, 'hour')}.</p>}
                  {(x.status === 'pending' || x.status === 'accepted') && (
                    <div className={s.acts}>
                      <Button size="lg" variant="secondary" onClick={() => setOut(x)}>
                        {x.status === 'pending' ? 'Withdraw' : 'I can’t do it now'}
                      </Button>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
          {(data.pagination?.totalPages ?? 1) > 1 && <Pages page={page} pages={data.pagination.totalPages} onPage={setPage} />}
        </>
      )}
      <Modal
        isOpen={!!out}
        onClose={() => setOut(null)}
        title="Give up your place?"
        footer={
          <>
            <Button size="lg" variant="secondary" onClick={() => setOut(null)}>
              Keep it
            </Button>
            <Button
              size="lg"
              variant="danger"
              isLoading={withdraw.isPending}
              onClick={() =>
                out &&
                withdraw.mutate(out._id, {
                  onSuccess: () => {
                    setOut(null)
                    toast.success('You’ve withdrawn')
                  },
                  onError: (e) => toast.error(getApiErrorMessage(e, 'That didn’t save. Try again.')),
                })
              }
            >
              Withdraw
            </Button>
          </>
        }
      >
        <p style={{ margin: 0, fontSize: 18 }}>They’ll offer “{out && jobOf(out).title}” to someone else. You may not be able to apply again.</p>
      </Modal>
    </Shell>
  )
}
