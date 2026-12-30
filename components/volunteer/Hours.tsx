'use client'

import { useMemo, useState, type CSSProperties, type FormEvent } from 'react'
import { X } from 'lucide-react'
import { useCancelHourLog, useLogHours, useMyAssignments, useMyHourLogs } from '@/api/hooks/useVolunteerProgram'
import { useMyApplications } from '@/api/hooks/useBusiness'
import a from '@/components/account/account.module.css'
import { Field, SelectField, TextField } from '@/components/account/Field'
import Shell, { Failed, SignIn } from '@/components/rewards/Shell'
import { PageLoader } from '@/components/StatePage'
import { Pages } from '@/components/studio/Boosts'
import { plural } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import { useAuthStore } from '@/store/authStore'
import type { HourLogStatus, ProofAttachment } from '@/types/volunteer'
import { campaignRef, dateOnly, localDay } from './data'
import s from './volunteer.module.css'

const PER_PAGE = 20
const STATE: Record<HourLogStatus, [string, string]> = { pending: ['Being checked', 'wait'], verified: ['Approved', 'good'], rejected: ['Turned down', 'bad'], cancelled: ['Removed', ''] }
const titleOf = (x: unknown) => (x && typeof x === 'object' && 'title' in x ? ((x as { title?: string }).title ?? '') : '')

/** Record time given. A time card beside the form shows what will be sent. */
export default function Hours() {
  const signedIn = useAuthStore((state) => state.isAuthenticated)
  const [show, setShow] = useState<'' | HourLogStatus>('')
  const [page, setPage] = useState(1)
  const logs = useMyHourLogs({ status: show || undefined, page, limit: PER_PAGE }, signedIn)
  const jobs = useMyAssignments(undefined, signedIn)
  const applied = useMyApplications({ limit: 50 }, signedIn)
  const save = useLogHours()
  const remove = useCancelHourLog()
  const [f, setF] = useState({ hours: '1', day: localDay(), words: '', what: '', link: '' })
  const [proofs, setProofs] = useState<ProofAttachment[]>([])
  const [proof, setProof] = useState({ url: '', caption: '' })
  const [error, setError] = useState('')
  const typed = (key: keyof typeof f) => ({ value: f[key], onChange: (e: { target: { value: string } }) => setF((x) => ({ ...x, [key]: e.target.value })) })

  // Offer the places this person already helps, so nobody has to know an ID.
  const places = useMemo(() => {
    const found = new Map<string, string>()
    for (const j of jobs.data?.assignments ?? []) {
      const c = campaignRef(j.campaign_id)
      if (c.id && ['accepted', 'in_progress', 'completed'].includes(j.status)) found.set(`campaign:${c.id}`, c.title)
    }
    for (const x of applied.data?.applications ?? []) {
      const o = x.opportunity_id
      if (typeof o === 'object' && o && ['accepted', 'completed'].includes(x.status)) found.set(`opportunity:${o._id}`, o.title)
    }
    return [...found]
  }, [jobs.data, applied.data])

  if (!signedIn)
    return (
      <Shell title="Your hours" back={['/volunteers', 'Volunteering']}>
        <SignIn>Log in to add the time you’ve given.</SignIn>
      </Shell>
    )

  const addProof = () => {
    if (!/^https?:\/\/\S+\.\S+/i.test(proof.url.trim())) return setError('Paste the full web address of your photo or post, starting with https://')
    setError('')
    setProofs([...proofs, { url: proof.url.trim(), type: 'link', caption: proof.caption.trim() }])
    setProof({ url: '', caption: '' })
  }
  const send = async (e: FormEvent) => {
    e.preventDefault()
    const n = Number(f.hours)
    const linked = f.link.match(/campaigns\/([\w-]+)/)?.[1]
    if (!(n > 0 && n <= 24)) return setError('Enter the hours you gave that day, up to 24')
    if (!f.day || f.day > localDay()) return setError('Choose today or a day before it')
    if (!f.what) return setError('Choose who you helped, so they can check your hours')
    if (f.what === 'other' && !linked) return setError('Paste the campaign’s web address, such as honestneed.com/campaigns/…')
    if (proof.url.trim()) return setError('Press Add to include your proof, or clear that box')
    setError('')
    const [kind, id] = f.what.split(/:(.*)/)
    try {
      await save.mutateAsync({
        hours: n,
        activity_date: new Date(f.day).toISOString(),
        description: f.words.trim() || undefined,
        campaign_id: f.what === 'other' ? linked : kind === 'campaign' ? id : undefined,
        opportunity_id: kind === 'opportunity' ? id : undefined,
        proof_attachments: proofs.length ? proofs : undefined,
      })
      setF({ hours: '1', day: localDay(), words: '', what: '', link: '' })
      setProofs([])
    } catch {
      // The message is already on screen, and nothing they typed is lost.
    }
  }

  const n = Math.min(24, Math.max(0, Number(f.hours) || 0))
  const pages = logs.data?.pagination?.totalPages ?? 1
  return (
    <Shell title="Your hours" lead="Add the time you’ve given. The campaign or business you helped checks it, and then it counts toward your level." back={['/volunteers', 'Volunteering']}>
      <div className={st.stack}>
        <section className={s.split}>
          <form noValidate onSubmit={send}>
            <div className={s.pair}>
              <Field label="Hours" type="number" inputMode="decimal" min={0.25} max={24} step={0.25} {...typed('hours')} />
              <Field label="Day" type="date" max={localDay()} {...typed('day')} />
            </div>
            <SelectField label="Who did you help?" value={f.what} onChange={(what) => setF((x) => ({ ...x, what }))} options={[...(f.what ? [] : [['', 'Choose one'] as [string, string]]), ...places, ['other', 'Another campaign']]} hint="They get your hours to check." />
            {f.what === 'other' && <Field label="Link to the campaign" type="url" inputMode="url" hint="Open the campaign and copy its address." {...typed('link')} />}
            <TextField label="What did you do?" rows={4} maxLength={2000} {...typed('words')} />
            <div style={{ display: 'grid', gap: 14 }}>
              <p>
                <strong>Proof (optional)</strong>
                <br />
                <span className={a.soft}>Link to a photo or post that shows it. Hours with proof can earn a kindness badge.</span>
              </p>
              {proofs.length > 0 && (
                <ul className={s.links}>
                  {proofs.map((p, i) => (
                    <li key={i}>
                      <span>{p.caption || p.url}</span>
                      <button type="button" aria-label={`Remove ${p.caption || p.url}`} onClick={() => setProofs(proofs.filter((_, x) => x !== i))}>
                        <X size={19} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <div className={s.pair}>
                <Field label="Link" type="url" inputMode="url" placeholder="https://" value={proof.url} onChange={(e) => setProof({ ...proof, url: e.target.value })} />
                <Field label="What it shows" maxLength={120} value={proof.caption} onChange={(e) => setProof({ ...proof, caption: e.target.value })} />
              </div>
              <Button size="lg" variant="secondary" onClick={addProof} disabled={!proof.url.trim()} style={{ justifySelf: 'start' }}>
                Add proof
              </Button>
            </div>
            {error && (
              <p className={a.problem} role="alert">
                {error}
              </p>
            )}
            <Button type="submit" size="xl" variant="gold" isLoading={save.isPending} style={{ justifySelf: 'start' }}>
              Save hours
            </Button>
          </form>
          <div className={s.cardBox} aria-hidden="true">
            <div className={s.timecard}>
              <b>{n || 0}</b>
              <p>{n === 1 ? 'hour' : 'hours'}</p>
              <ul>
                {Array.from({ length: 12 }, (_, i) => (
                  <li key={i} style={{ '--f': `${Math.max(0, Math.min(1, n - i)) * 100}%` } as CSSProperties} />
                ))}
              </ul>
              <dl>
                <div>
                  <dt>Day</dt>
                  <dd>{f.day ? dateOnly(f.day) : 'Not set'}</dd>
                </div>
                <div>
                  <dt>For</dt>
                  <dd>{places.find(([id]) => id === f.what)?.[1] ?? (f.what === 'other' ? 'Another campaign' : 'Not chosen yet')}</dd>
                </div>
                {proofs.length > 0 && (
                  <div>
                    <dt>Proof</dt>
                    <dd>{plural(proofs.length, 'link')}</dd>
                  </div>
                )}
              </dl>
            </div>
          </div>
        </section>
        <section>
          <div className={st.headRow}>
            <h2>What you’ve added</h2>
            <div className={st.pills}>
              {(
                [
                  ['', 'All'],
                  ['pending', 'Being checked'],
                  ['verified', 'Approved'],
                  ['rejected', 'Turned down'],
                ] as const
              ).map(([id, name]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={show === id}
                  onClick={() => {
                    setShow(id)
                    setPage(1)
                  }}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
          {logs.isLoading ? (
            <PageLoader label="Finding your hours" />
          ) : logs.isError && !logs.data ? (
            <Failed what="your hours" retry={logs.refetch} />
          ) : !logs.data?.logs.length ? (
            <p className={st.none}>{show ? 'Nothing here right now.' : 'You haven’t added any hours yet.'}</p>
          ) : (
            <>
              <ul className={a.rows}>
                {logs.data.logs.map((log) => (
                  <li key={log._id} className={a.row} style={{ flexWrap: 'wrap' }}>
                    <span style={{ flexBasis: 240 }}>
                      {plural(log.hours, 'hour')}, {dateOnly(log.activity_date)}
                      <small>
                        {[titleOf(log.campaign_id) || titleOf(log.opportunity_id), log.description].filter(Boolean).join('. ')}
                        {log.proof_of_kindness && ' (proof of kindness)'}
                        {log.decision_note && (
                          <>
                            <br />
                            Their note: {log.decision_note}
                          </>
                        )}
                      </small>
                    </span>
                    <span className={s.state} data-tone={STATE[log.status][1]} style={{ flex: 'none' }}>
                      {STATE[log.status][0]}
                    </span>
                    {log.status === 'pending' && (
                      <Button variant="secondary" isLoading={remove.isPending && remove.variables === log._id} onClick={() => remove.mutate(log._id)}>
                        Remove
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
              {pages > 1 && <Pages page={page} pages={pages} onPage={setPage} />}
            </>
          )}
        </section>
      </div>
    </Shell>
  )
}
