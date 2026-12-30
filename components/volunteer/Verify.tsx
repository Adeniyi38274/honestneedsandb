'use client'

import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useMyOpportunities, useOwnBusinessProfile } from '@/api/hooks/useBusiness'
import { useLogsForVerification, useVerifyHourLog } from '@/api/hooks/useVolunteerProgram'
import a from '@/components/account/account.module.css'
import { SelectField, TextField } from '@/components/account/Field'
import { person } from '@/components/community/people'
import { Modal } from '@/components/Modal'
import Shell, { Failed } from '@/components/rewards/Shell'
import { PageLoader } from '@/components/StatePage'
import { Pages } from '@/components/studio/Boosts'
import { plural, useMine } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import type { VolunteerHourLog } from '@/types/volunteer'
import { dateOnly } from './data'
import s from './volunteer.module.css'

/** Hours volunteers say they gave, for the person they gave them to. */
export default function Verify() {
  const router = useRouter()
  const params = useSearchParams()
  const campaign_id = params.get('campaign_id') || undefined
  const opportunity_id = params.get('opportunity_id') || undefined
  const chosen = campaign_id ? `campaign_id:${campaign_id}` : opportunity_id ? `opportunity_id:${opportunity_id}` : ''
  const mine = useMine({ limit: 100 })
  const business = useOwnBusinessProfile()
  const jobs = useMyOpportunities({ limit: 100 }, !!business.data)
  const [status, setStatus] = useState<'pending' | 'verified' | 'rejected'>('pending')
  const [page, setPage] = useState(1)
  const [kind, setKind] = useState<Record<string, boolean>>({})
  const [no, setNo] = useState<VolunteerHourLog | null>(null)
  const [why, setWhy] = useState('')
  const logs = useLogsForVerification({ campaign_id, opportunity_id, status, page, limit: 20 }, !!chosen)
  const decide = useVerifyHourLog()

  const places: [string, string][] = [
    ...(mine.data?.campaigns ?? []).filter((c) => c.status !== 'draft').map((c): [string, string] => [`campaign_id:${c.id}`, c.title]),
    ...(jobs.data?.opportunities ?? []).map((o): [string, string] => [`opportunity_id:${o.id}`, o.title]),
  ]
  if (chosen && !places.some(([id]) => id === chosen)) places.unshift([chosen, campaign_id ? 'This campaign' : 'This job'])
  const loading = mine.isLoading || business.isLoading || jobs.isLoading
  const pages = logs.data?.pagination?.totalPages ?? 1
  const refused = (logs.error as { response?: { status?: number } } | null)?.response?.status === 403

  return (
    <Shell title="Approve hours" lead="Volunteers record the time they gave you. Say whether it’s right, and it counts toward their level." back={['/volunteers', 'Volunteering']}>
      {loading ? (
        <PageLoader label="Finding your campaigns" />
      ) : places.length === 0 ? (
        <p className={st.none}>{mine.isError ? 'We couldn’t load your campaigns. Refresh the page to try again.' : 'When you have a campaign or a volunteer job, hours people give to it will wait for you here.'}</p>
      ) : (
        <>
          <div className={st.tools}>
            <SelectField
              label="Hours given to"
              value={chosen}
              onChange={(v) => {
                const [key, id] = v.split(':')
                setPage(1)
                router.replace(v ? `/volunteers/verify?${key}=${encodeURIComponent(id)}` : '/volunteers/verify', { scroll: false })
              }}
              options={[['', 'Choose a campaign or job'], ...places]}
            />
            <div className={st.pills}>
              {(
                [
                  ['pending', 'To check'],
                  ['verified', 'Approved'],
                  ['rejected', 'Turned down'],
                ] as const
              ).map(([id, name]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={status === id}
                  onClick={() => {
                    setStatus(id)
                    setPage(1)
                  }}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
          {!chosen ? (
            <p className={st.none}>Choose which one to check.</p>
          ) : logs.isLoading ? (
            <PageLoader label="Finding hours" />
          ) : logs.isError && !logs.data ? (
            refused ? (
              <p className={st.none}>Only the person running this can check its hours.</p>
            ) : (
              <Failed what="these hours" retry={logs.refetch} />
            )
          ) : !logs.data?.logs.length ? (
            <p className={st.none}>{status === 'pending' ? 'Nothing to check right now.' : 'Nothing here yet.'}</p>
          ) : (
            <>
              <ul className={s.jobs}>
                {logs.data.logs.map((log) => {
                  const who = person(log.volunteer_id, 'A volunteer')
                  const busy = decide.isPending && decide.variables?.logId === log._id
                  return (
                    <li key={log._id} className={s.job}>
                      <header>
                        <h2>{plural(log.hours, 'hour')}</h2>
                        {log.proof_of_kindness && (
                          <span className={s.state} data-tone="good">
                            Proof of kindness
                          </span>
                        )}
                      </header>
                      <p className={s.from}>
                        {who.name}, {dateOnly(log.activity_date)}
                      </p>
                      {log.description && <p className={s.words}>{log.description}</p>}
                      {log.proof_attachments?.length > 0 && (
                        <p className={s.words}>
                          {log.proof_attachments
                            .filter((p) => /^https?:\/\//i.test(p.url))
                            .map((p, i) => (
                              <a key={i} className={a.link} href={p.url} target="_blank" rel="noopener noreferrer nofollow" style={{ marginRight: 20 }}>
                                {p.caption || `Proof ${i + 1}`}
                              </a>
                            ))}
                        </p>
                      )}
                      {log.status === 'pending' ? (
                        <>
                          {log.proof_attachments?.length > 0 && (
                            <label className={a.tick} style={{ marginTop: 20 }}>
                              <input type="checkbox" checked={!!kind[log._id]} onChange={(e) => setKind({ ...kind, [log._id]: e.target.checked })} />
                              The proof shows it
                              <small>This counts toward their kindness badge.</small>
                            </label>
                          )}
                          <div className={s.acts}>
                            <Button size="lg" isLoading={busy && decide.variables?.payload.decision === 'verify'} onClick={() => decide.mutate({ logId: log._id, payload: { decision: 'verify', proof_of_kindness: !!kind[log._id] } })}>
                              Approve
                            </Button>
                            <Button
                              size="lg"
                              variant="secondary"
                              onClick={() => {
                                setWhy('')
                                setNo(log)
                              }}
                            >
                              This isn’t right
                            </Button>
                          </div>
                        </>
                      ) : (
                        log.decision_note && <p className={s.words}>Your note: {log.decision_note}</p>
                      )}
                    </li>
                  )
                })}
              </ul>
              {pages > 1 && <Pages page={page} pages={pages} onPage={setPage} />}
            </>
          )}
        </>
      )}
      <Modal
        isOpen={!!no}
        onClose={() => setNo(null)}
        title="Turn these hours down?"
        footer={
          <>
            <Button size="lg" variant="secondary" onClick={() => setNo(null)}>
              Go back
            </Button>
            <Button size="lg" variant="danger" isLoading={decide.isPending} onClick={() => no && decide.mutate({ logId: no._id, payload: { decision: 'reject', note: why.trim() || undefined } }, { onSuccess: () => setNo(null) })}>
              Turn down
            </Button>
          </>
        }
      >
        <TextField label="Tell them what’s wrong (optional)" rows={3} maxLength={500} value={why} onChange={(e) => setWhy(e.target.value)} />
      </Modal>
    </Shell>
  )
}
