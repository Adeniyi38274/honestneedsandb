'use client'

import { useRef, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { Plus } from 'lucide-react'
import { toast } from 'react-toastify'
import { useCloseOpportunity, useCreateOpportunity, useMyOpportunities, useUpdateOpportunity } from '@/api/hooks/useBusiness'
import a from '@/components/account/account.module.css'
import { Field, SelectField, Switch, TextField } from '@/components/account/Field'
import { Modal } from '@/components/Modal'
import { Failed } from '@/components/rewards/Shell'
import { PageLoader } from '@/components/StatePage'
import { plural } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import { WORK, dateOnly, list, localDay, placeOf } from '@/components/volunteer/data'
import v from '@/components/volunteer/volunteer.module.css'
import { getApiErrorMessage } from '@/lib/api'
import type { OpportunityCategory, OpportunityCreatePayload, VolunteerOpportunity } from '@/types/business'
import { DEFAULT_WORK } from './data'

const stateOf = (o: VolunteerOpportunity): [string, string] => (o.status === 'open' ? ['Open', 'good'] : o.status === 'expired' ? ['Last day has passed', 'wait'] : o.is_full ? ['Full', 'good'] : ['Closed', ''])

/** Volunteer jobs this business has posted. */
export default function Jobs() {
  const { data, isLoading, isError, refetch } = useMyOpportunities({ limit: 50 })
  const close = useCloseOpportunity()
  const [form, setForm] = useState<VolunteerOpportunity | 'new' | null>(null)
  const [closing, setClosing] = useState<VolunteerOpportunity | null>(null)
  if (form) return <JobForm job={form === 'new' ? null : form} onDone={() => setForm(null)} />
  const jobs = data?.opportunities ?? []
  return (
    <div>
      <div className={st.headRow}>
        <div>
          <h1 style={{ fontSize: 'clamp(38px, 5vw, 64px)' }}>Volunteer jobs</h1>
          <p className={a.lead}>Ask neighbors for a hand. You choose who to say yes to.</p>
        </div>
        {jobs.length > 0 && (
          <Button size="xl" variant="gold" icon={<Plus size={20} />} onClick={() => setForm('new')}>
            Post a job
          </Button>
        )}
      </div>
      {isLoading ? (
        <PageLoader label="Finding your jobs" />
      ) : isError && !data ? (
        <Failed what="your jobs" retry={refetch} />
      ) : jobs.length === 0 ? (
        <div className={st.nothing}>
          <h2>You haven’t posted a job yet</h2>
          <p className={a.lead} style={{ marginTop: 0 }}>
            Say what needs doing, when and where. People nearby can apply straight away.
          </p>
          <Button size="xl" variant="gold" onClick={() => setForm('new')}>
            Post your first job
          </Button>
        </div>
      ) : (
        <ul className={v.jobs}>
          {jobs.map((o) => (
            <li key={o.id} className={v.job}>
              <header>
                <h2>
                  <Link href={`/opportunities/${o.id}`}>{o.title}</Link>
                </h2>
                <span className={v.state} data-tone={stateOf(o)[1]}>
                  {stateOf(o)[0]}
                </span>
              </header>
              <dl>
                <div>
                  <dt>Places taken</dt>
                  <dd>
                    {o.slots_filled} of {o.slots_available}
                  </dd>
                </div>
                <div>
                  <dt>Where</dt>
                  <dd>{placeOf(o)}</dd>
                </div>
                {o.start_date && (
                  <div>
                    <dt>Starts</dt>
                    <dd>{dateOnly(o.start_date)}</dd>
                  </div>
                )}
              </dl>
              <div className={v.acts}>
                <Button as="link" size="lg" href={`/business/opportunities/${o.id}/applications`} variant={o.applications_count ? 'primary' : 'secondary'}>
                  {o.applications_count ? `See ${plural(o.applications_count, 'application')}` : 'Applications'}
                </Button>
                {(o.status !== 'closed' || o.is_full) && (
                  <>
                    <Button size="lg" variant="secondary" onClick={() => setForm(o)}>
                      {o.is_full ? 'Add places' : 'Edit'}
                    </Button>
                    {o.status !== 'closed' && (
                      <Button size="lg" variant="ghost" onClick={() => setClosing(o)}>
                        Close
                      </Button>
                    )}
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      <Modal
        isOpen={!!closing}
        onClose={() => setClosing(null)}
        title="Close this job?"
        footer={
          <>
            <Button size="lg" variant="secondary" onClick={() => setClosing(null)}>
              Keep it open
            </Button>
            <Button
              size="lg"
              variant="danger"
              isLoading={close.isPending}
              onClick={() =>
                closing &&
                close.mutate(closing.id, {
                  onSuccess: () => {
                    setClosing(null)
                    toast.success('The job is closed')
                  },
                  onError: (e) => toast.error(getApiErrorMessage(e, 'That didn’t save. Try again.')),
                })
              }
            >
              Close the job
            </Button>
          </>
        }
      >
        <p style={{ margin: 0, fontSize: 18 }}>Nobody else will be able to apply for “{closing?.title}”, and you can’t open it again. You can still answer people who already applied.</p>
      </Modal>
    </div>
  )
}

const dateIn = (iso?: string | null) => iso?.slice(0, 10) ?? ''
const count = (text: string) => (Number(text) > 0 ? Number(text) : undefined)

function JobForm({ job, onDone }: { job: VolunteerOpportunity | null; onDone: () => void }) {
  const form = useRef<HTMLFormElement>(null)
  const create = useCreateOpportunity()
  const update = useUpdateOpportunity()
  const [f, setF] = useState({
    title: job?.title ?? '',
    words: job?.description ?? '',
    kind: job?.category ?? DEFAULT_WORK,
    skills: job?.skills_required?.join(', ') ?? '',
    address: job?.location?.address ?? '',
    city: job?.location?.city ?? '',
    state: job?.location?.state ?? '',
    hours: String(job?.time_commitment?.hours_per_week ?? ''),
    weeks: String(job?.time_commitment?.duration_weeks ?? ''),
    schedule: job?.time_commitment?.schedule_notes ?? '',
    places: String(job?.slots_available ?? 1),
    from: dateIn(job?.start_date),
    to: dateIn(job?.end_date),
  })
  const [remote, setRemote] = useState(job?.is_remote ?? false)
  const [wrong, setWrong] = useState<Record<string, string>>({})
  const typed = (key: keyof typeof f) => ({ value: f[key], error: wrong[key], onChange: (e: { target: { value: string } }) => setF((x) => ({ ...x, [key]: e.target.value })) })

  const save = async (e: FormEvent) => {
    e.preventDefault()
    const errors: Record<string, string> = {}
    const places = Number(f.places)
    if (f.title.trim().length < 5) errors.title = 'Use 5 letters or more'
    if (f.words.trim().length < 20) errors.words = 'Say a little more, 20 letters or so'
    if (!Number.isInteger(places) || places < 1 || places > 500) errors.places = 'Enter 1 to 500'
    else if (job && places < job.slots_filled) errors.places = `${plural(job.slots_filled, 'place')} already taken`
    if (Number(f.hours) < 0 || Number(f.hours) > 80) errors.hours = 'Enter up to 80'
    if (Number(f.weeks) < 0 || Number(f.weeks) > 104) errors.weeks = 'Enter up to 104'
    if (f.to && f.to < localDay() && f.to !== dateIn(job?.end_date)) errors.to = 'Choose a day that hasn’t passed'
    if (f.from && f.to && f.to < f.from) errors.to = 'This needs to be after the first day'
    setWrong(errors)
    if (Object.keys(errors).length) {
      requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
      return
    }
    const payload: OpportunityCreatePayload = {
      title: f.title.trim(),
      description: f.words.trim(),
      category: f.kind as OpportunityCategory,
      skills_required: list(f.skills, 15).map((x) => x.slice(0, 60)),
      is_remote: remote,
      location: remote ? {} : { address: f.address.trim(), city: f.city.trim(), state: f.state.trim() },
      time_commitment: { hours_per_week: count(f.hours), duration_weeks: count(f.weeks), schedule_notes: f.schedule.trim() || undefined },
      slots_available: places,
      start_date: f.from || null,
      end_date: f.to || null,
    }
    try {
      if (job) await update.mutateAsync({ id: job.id, payload })
      else await create.mutateAsync(payload)
      toast.success(job ? 'The job is saved' : 'Your job is posted')
      onDone()
      window.scrollTo({ top: 0 })
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'That didn’t save. Try again.'))
    }
  }

  return (
    <div className={v.split}>
      <form ref={form} noValidate onSubmit={save}>
        <h1 style={{ fontSize: 'clamp(38px, 5vw, 64px)', marginBottom: 12 }}>{job ? 'Edit this job' : 'Post a job'}</h1>
        <Field label="What’s the job?" maxLength={150} placeholder="Pack food boxes on Saturday" {...typed('title')} />
        <TextField label="What will people do?" rows={5} maxLength={5000} {...typed('words')} />
        <SelectField label="Kind of work" value={f.kind} onChange={(kind) => setF((x) => ({ ...x, kind: kind as OpportunityCategory }))} options={Object.entries(WORK)} hint="This decides which questions people answer when they apply." />
        <Field label="Useful skills (optional)" hint="Up to 15, with commas between them." {...typed('skills')} />
        <Switch label="People can do this from home" checked={remote} onChange={setRemote} />
        {!remote && (
          <>
            <Field label="Street address (optional)" hint="Anyone can see this on the job’s page." autoComplete="street-address" {...typed('address')} />
            <div className={v.pair}>
              <Field label="City (optional)" autoComplete="address-level2" {...typed('city')} />
              <Field label="State (optional)" autoComplete="address-level1" {...typed('state')} />
            </div>
          </>
        )}
        <div className={v.pair}>
          <Field label="Hours a week (optional)" type="number" inputMode="numeric" min={1} max={80} {...typed('hours')} />
          <Field label="For how many weeks? (optional)" type="number" inputMode="numeric" min={1} max={104} {...typed('weeks')} />
        </div>
        <Field label="Days and times (optional)" maxLength={300} placeholder="Saturdays, 9 to 1" {...typed('schedule')} />
        <div className={v.pair}>
          <Field label="First day (optional)" type="date" min={job ? undefined : localDay()} {...typed('from')} />
          <Field label="Last day to apply (optional)" type="date" min={f.from || (job ? undefined : localDay())} {...typed('to')} />
        </div>
        <Field label="How many people do you need?" type="number" inputMode="numeric" min={1} max={500} {...typed('places')} />
        <div className={a.buttons}>
          <Button type="submit" size="xl" variant={job ? 'primary' : 'gold'} isLoading={create.isPending || update.isPending}>
            {job ? 'Save' : 'Post the job'}
          </Button>
          <Button size="xl" variant="secondary" onClick={onDone}>
            Cancel
          </Button>
        </div>
      </form>
      <aside className={v.cardBox} aria-hidden="true">
        <div className={v.timecard} style={{ clipPath: 'none' }}>
          <h2 style={{ fontSize: 28, overflowWrap: 'anywhere' }}>{f.title || 'Your job'}</h2>
          <dl style={{ marginTop: 20 }}>
            {[
              ['Where', remote ? 'From home' : [f.city, f.state].filter(Boolean).join(', ') || 'In person'],
              ['Each week', count(f.hours) ? plural(Number(f.hours), 'hour') : ''],
              ['When', f.schedule],
              ['Starts', dateOnly(f.from)],
              ['Places', f.places],
            ]
              .filter(([, x]) => x)
              .map(([label, x]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{x}</dd>
                </div>
              ))}
          </dl>
        </div>
      </aside>
    </div>
  )
}
