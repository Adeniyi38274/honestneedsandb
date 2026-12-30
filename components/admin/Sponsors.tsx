'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAdminDo, useAdminRefresh } from '@/api/hooks/useAdmin'
import a from '@/components/account/account.module.css'
import { SelectField } from '@/components/account/Field'
import { webUrl } from '@/components/business/data'
import { dollars } from '@/components/sponsor/data'
import Photo from '@/components/studio/Photo'
import { whole } from '@/components/studio/data'
import { Button } from '@/components/ui/Button'
import { apiClient } from '@/lib/api'
import { dateOf, words, type Tone } from './data'
import { Ask, Load, None, Pairs, State, Top, type Question } from './parts'
import { useMay } from './nav'
import s from './admin.module.css'

interface Sponsorship {
  _id: string
  businessName?: string
  sponsorName?: string
  email?: string
  logoUrl?: string
  tierName?: string
  tagline?: string
  missionStatement?: string
  websiteUrl?: string
  grossAmount?: number
  platformFee?: number
  netAmount?: number
  status: string
  paymentVerifiedByAdmin?: boolean
  adminTasks?: { _id?: string; taskDescription: string; isComplete: boolean; completedAt?: string }[]
}
interface Reply {
  sponsorships: Sponsorship[]
  stats: { totalActive?: number; totalGrossRevenue?: number; totalPlatformFees?: number; pendingVerification?: number }
}
const STATUS: Record<string, [string, Tone]> = {
  pending_payment: ['Hasn’t paid', 'wait'],
  pending_onboarding: ['Paid, needs their details', 'wait'],
  active: ['Live', 'good'],
  suspended: ['Paused', 'bad'],
  expired: ['Finished', ''],
}

export default function Sponsors() {
  const [status, setStatus] = useState('')
  const [tierGroup, setGroup] = useState('')
  const [q, setQ] = useState<Question | null>(null)
  const refresh = useAdminRefresh()
  const run = useAdminDo()
  const found = useQuery({
    queryKey: ['admin', 'sponsorships', status, tierGroup],
    queryFn: async () => (await apiClient.get<{ data: Reply }>('/sponsorships/admin', { params: { ...(status && { status }), ...(tierGroup && { tierGroup }) } })).data.data,
  })
  const act = useMay()('finance:act')
  const patch = (x: Sponsorship, what: string, body?: object) => apiClient.patch(`/sponsorships/${x._id}/${what}`, body)
  return (
    <>
      <Top title="Sponsors">Check that each one has paid, and do what we promised them.</Top>
      <Load from={found} what="sponsors">
        {({ sponsorships = [], stats = {} }) => (
          <>
            <dl className={a.facts} style={{ marginTop: 0 }}>
              <div>
                <dt>Live sponsors</dt>
                <dd>{whole(stats.totalActive ?? 0)}</dd>
              </div>
              <div>
                <dt>Paid by sponsors</dt>
                <dd>{dollars(stats.totalGrossRevenue ?? 0)}</dd>
              </div>
              <div>
                <dt>Our fees</dt>
                <dd>{dollars(stats.totalPlatformFees ?? 0)}</dd>
              </div>
              <div>
                <dt>Haven’t paid yet</dt>
                <dd>{whole(stats.pendingVerification ?? 0)}</dd>
              </div>
            </dl>
            <div className={s.filters} data-few="" style={{ marginTop: 44 }}>
              <SelectField label="Show" value={status} onChange={setStatus} options={[['', 'All sponsors'], ...Object.entries(STATUS).map(([k, [name]]): [string, string] => [k, name])]} />
              <SelectField label="Size" value={tierGroup} onChange={setGroup} options={[['', 'Any size'], ['individual', 'Under $5,000'], ['organization', '$5,000 or more']]} />
            </div>
            {sponsorships.length ? (
              <ul className={s.list}>
                {sponsorships.map((x) => {
                  const name = x.businessName || x.sponsorName || 'A kind sponsor'
                  const tasks = x.adminTasks ?? []
                  const left = tasks.filter((t) => !t.isComplete).length
                  const site = webUrl(x.websiteUrl)
                  return (
                    <li key={x._id} className={s.item}>
                      <div className={s.lined}>
                        <span className={s.logo}>
                          <Photo src={x.logoUrl} title={name} />
                        </span>
                        <div>
                          <h3>{name}</h3>
                          <p className={s.meta}>
                            <span>{x.tierName}</span>
                            <span>{dollars(x.grossAmount ?? 0)}</span>
                            <span>{x.paymentVerifiedByAdmin ? 'Payment checked' : 'Payment not checked'}</span>
                            {left > 0 && <span>{left} left to do</span>}
                          </p>
                        </div>
                      </div>
                      <State as={STATUS[x.status] ?? [words(x.status), '']} />
                      <details className={s.more} style={{ gridColumn: '1 / -1', margin: 0 }}>
                        <summary>Details and what we promised</summary>
                        <div className={s.two} style={{ marginTop: 14 }}>
                          <Pairs rows={[['Contact', x.sponsorName], ['Email', x.email], [x.status === 'pending_payment' ? 'Owes' : 'Paid', dollars(x.grossAmount ?? 0)], ['Our fee', dollars(x.platformFee ?? 0)], ['Left after the fee', dollars(x.netAmount ?? 0)], ['Tagline', x.tagline], ['Their mission', x.missionStatement], ['Website', site && <a key="w" href={site} target="_blank" rel="noopener noreferrer">{x.websiteUrl}</a>]]} />
                          <fieldset className={s.checks}>
                            <legend>What we promised</legend>
                            {tasks.length ? (
                              tasks.map((t, i) => (
                                <label key={t._id ?? i}>
                                  <input
                                    type="checkbox"
                                    checked={t.isComplete}
                                    disabled={t.isComplete || !act}
                                    onChange={() => setQ({ title: 'Is this done?', text: `“${t.taskDescription}”. You can’t untick it afterwards.`, action: 'Yes, it’s done', done: 'Marked as done', run: () => patch(x, 'complete-task', { taskIndex: i }).then(refresh) })}
                                  />
                                  <span>
                                    {t.taskDescription}
                                    {t.completedAt && <small>Done {dateOf(t.completedAt)}</small>}
                                  </span>
                                </label>
                              ))
                            ) : (
                              <p>Nothing to do for this one.</p>
                            )}
                          </fieldset>
                        </div>
                      </details>
                      {act && (<div className={s.acts}>
                        {x.status === 'pending_payment' && (
                          <Button size="sm" onClick={() => setQ({ title: 'Has the money arrived?', text: `Check your payment account for ${dollars(x.grossAmount ?? 0)} from ${name} first.`, action: 'Yes, it’s here', done: 'Payment checked', run: () => patch(x, 'admin-verify').then(refresh) })}>
                            Payment arrived
                          </Button>
                        )}
                        {x.status === 'active' && (
                          <Button size="sm" variant="danger" onClick={() => setQ({ title: `Pause ${name}?`, text: 'Their name and logo stop showing on the site.', action: 'Pause', danger: true, done: 'Paused', run: () => patch(x, 'suspend').then(refresh) })}>
                            Pause
                          </Button>
                        )}
                        {x.status === 'suspended' && (
                          <Button size="sm" onClick={() => run(() => patch(x, 'suspend'), 'Showing again')}>
                            Show again
                          </Button>
                        )}
                      </div>)}
                    </li>
                  )
                })}
              </ul>
            ) : (
              <None>No sponsors here.</None>
            )}
          </>
        )}
      </Load>
      <Ask q={q} onClose={() => setQ(null)} />
    </>
  )
}
