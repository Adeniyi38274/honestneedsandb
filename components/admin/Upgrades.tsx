'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useCampaignUpgradeStats, useCampaignUpgrades } from '@/api/hooks/useAdmin'
import type { CampaignUpgradeRecord } from '@/api/services/adminService'
import a from '@/components/account/account.module.css'
import { SelectField } from '@/components/account/Field'
import { Lengths } from '@/components/studio/Bars'
import { plural, whole } from '@/components/studio/data'
import { dateOf, words, type Tone } from './data'
import { Load, None, Pager, State, Top } from './parts'
import s from './admin.module.css'

const STATUS: Record<string, [string, Tone]> = {
  pending_owner_approval: ['Waiting for the owner', 'wait'],
  completed: ['Upgraded', 'good'],
  rejected: ['Turned down', 'bad'],
  cancelled: ['Cancelled', ''],
  expired: ['Ran out', ''],
  failed: ['Failed', 'bad'],
}
const nameOf = (who: CampaignUpgradeRecord['initiated_by']) => (typeof who === 'object' && (who?.display_name || who?.email)) || 'someone'

export default function Upgrades() {
  const [status, setStatus] = useState('all')
  const [by, setBy] = useState('all')
  const [page, setPage] = useState(1)
  const [since] = useState(() => new Date(Date.now() - 30 * 864e5).toISOString())
  const found = useCampaignUpgrades({ status, initiator_type: by, page, limit: 25 })
  const { data: stats } = useCampaignUpgradeStats({ start_date: since })
  return (
    <>
      <Top title="Upgrades">Free campaigns that were turned into ones that can pay people to share.</Top>
      <div className={s.stack}>
        {stats && (
          <section>
            <h2>The last 30 days</h2>
            <dl className={a.facts}>
              <div>
                <dt>Tried</dt>
                <dd>{whole(stats.funnel.attempted)}</dd>
                <span className={a.soft}>{whole(stats.funnel.succeeded)} went through</span>
              </div>
              <div>
                <dt>Stopped by payouts</dt>
                <dd>{whole(stats.funnel.payout_gate_failures)}</dd>
                <span className={a.soft}>No payout method yet</span>
              </div>
              <div>
                <dt>Offered by sponsors</dt>
                <dd>{whole(stats.funnel.sponsored.requested)}</dd>
                <span className={a.soft}>{whole(stats.funnel.sponsored.approved)} accepted</span>
              </div>
              <div>
                <dt>Boosts</dt>
                <dd>{whole(stats.boosts.counted)}</dd>
                <span className={a.soft}>
                  {whole(stats.boosts.suppressed)} not counted, {whole(stats.boosts.revoked)} taken away
                </span>
              </div>
            </dl>
            {stats.boosts.suppression_rate >= 40 && <p className={s.note} style={{ marginTop: 24 }}>We stopped counting {Math.round(stats.boosts.suppression_rate)}% of boosts. That can mean people are cheating.</p>}
            {stats.funnel.failures_by_reason.length > 0 && (
              <div style={{ marginTop: 44 }}>
                <h3>Why upgrades failed</h3>
                <Lengths format={whole} rows={stats.funnel.failures_by_reason.map((f) => ({ name: words(f.reason_code), value: f.count }))} />
              </div>
            )}
          </section>
        )}
        <section>
          <h2>Every upgrade</h2>
          <div className={s.filters} data-few="">
            <SelectField label="Show" value={status} onChange={(v) => (setStatus(v), setPage(1))} options={[['all', 'All'], ...Object.entries(STATUS).map(([k, [name]]): [string, string] => [k, name])]} />
            <SelectField label="Asked for by" value={by} onChange={(v) => (setBy(v), setPage(1))} options={[['all', 'Anyone'], ['creator', 'The owner'], ['sponsor', 'A sponsor'], ['admin', 'Staff']]} />
          </div>
          <Load from={found} what="upgrades">
            {({ upgrades, pagination }) =>
              upgrades.length ? (
                <>
                  <ul className={s.list} data-stale={found.isPlaceholderData || undefined}>
                    {upgrades.map((u) => (
                      <li key={u._id} className={s.item}>
                        <div>
                          <h3>{u.campaign_ref ? <Link href={`/campaigns/${u.campaign_ref}`} target="_blank">{u.campaign_title || u.campaign_ref}</Link> : u.campaign_title || 'A campaign'}</h3>
                          <p className={s.meta}>
                            <span>Owned by {nameOf(u.owner_id)}</span>
                            <span>Asked for by {u.initiator_type === 'creator' ? 'the owner' : nameOf(u.initiated_by)}</span>
                            <span>{dateOf(u.created_at)}</span>
                            {u.status === 'pending_owner_approval' && u.expires_at && <span>Runs out {dateOf(u.expires_at)}</span>}
                          </p>
                          {(u.admin_note || u.rejection_reason || u.reason) && <p className={s.words}>{u.admin_note || u.rejection_reason || u.reason}</p>}
                        </div>
                        <State as={STATUS[u.status] ?? [words(u.status), '']} />
                      </li>
                    ))}
                  </ul>
                  <Pager of={pagination} onPage={setPage} />
                </>
              ) : (
                <None>{plural(0, 'upgrade')} here.</None>
              )
            }
          </Load>
        </section>
      </div>
    </>
  )
}
