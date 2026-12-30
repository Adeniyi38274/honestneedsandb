'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useAdminDo, useAdminRefresh, useCampaignQueue } from '@/api/hooks/useAdmin'
import { adminService, type ModerationCampaign } from '@/api/services/adminService'
import { SelectField } from '@/components/account/Field'
import { plural, when } from '@/components/studio/data'
import { Button } from '@/components/ui/Button'
import Boosts from './Boosts'
import { useMay } from './nav'
import { stateOf, type Tone } from './data'
import { Ask, Load, None, Pager, State, Top, type Question } from './parts'
import Upgrade from './Upgrade'
import s from './admin.module.css'

const REVIEW: Record<string, [string, Tone]> = {
  pending: ['Not looked at', 'wait'],
  approved: ['Looked at', 'good'],
  flagged: ['Flagged', 'bad'],
  escalated: ['Passed up', 'wait'],
  rejected: ['Taken down', 'bad'],
}
const SHOW: [string, string][] = [...Object.entries(REVIEW).map(([k, [name]]): [string, string] => [k, name]), ['all', 'All campaigns']]

/** Campaigns go live by themselves. This is where staff look them over and take down the bad ones. */
export default function Campaigns() {
  const [status, setStatus] = useState(useSearchParams().get('status') || 'pending')
  const [sort, setSort] = useState('oldest')
  const [page, setPage] = useState(1)
  const [q, setQ] = useState<Question | null>(null)
  const [upgrading, setUpgrading] = useState<string | null>(null)
  const [boosts, setBoosts] = useState<string | null>(null)
  const act = useMay()('campaign_moderation:act')
  const found = useCampaignQueue({ status, sort, page, limit: 20 })
  const refresh = useAdminRefresh()
  const run = useAdminDo()

  const decide = (c: ModerationCampaign, decision: string, words: string) => adminService.moderateCampaign(c._id, { decision, reason: words || undefined }).then(refresh)
  const pause = (c: ModerationCampaign, on: boolean) => (words: string) => (on ? adminService.pauseCampaign(c._id, words || undefined) : adminService.resumeCampaign(c._id, words || undefined)).then(refresh)

  return (
    <>
      <Top title="Campaigns">Campaigns go live as soon as their owner posts them. Look them over here, and take down any that break the rules.</Top>
      <div className={s.filters} data-few="">
        <SelectField label="Show" value={status} onChange={(v) => (setStatus(v), setPage(1))} options={SHOW} />
        <SelectField label="Order" value={sort} onChange={(v) => (setSort(v), setPage(1))} options={[['oldest', 'Oldest first'], ['newest', 'Newest first'], ['most_reported', 'Most reported'], ['highest_risk', 'Highest risk']]} />
      </div>
      <Load from={found} what="these campaigns">
        {({ campaigns, pagination }) =>
          campaigns.length ? (
            <>
              <ul className={s.list} data-stale={found.isPlaceholderData || undefined}>
                {campaigns.map((c) => {
                  const m = c.moderation
                  const down = m?.review_status === 'rejected'
                  const why = m?.rejection_reason || m?.flag_reason || m?.review_notes
                  return (
                    <li key={c._id} className={s.item}>
                      <div>
                        <h3>
                          <Link href={`/campaigns/${c._id}`} target="_blank">
                            {c.title}
                          </Link>
                        </h3>
                        <p className={s.meta}>
                          <span>
                            By {c.creator_id ? <Link href={`/admin/users/${c.creator_id._id}`}>{c.creator_id.display_name}</Link> : 'someone who has left'}
                          </span>
                          <span>{when(c.created_at)}</span>
                          <span>{stateOf(c.status)[0]}</span>
                          {c.campaign_type === 'sharing' && <span>Pays people to share</span>}
                          {!!m?.report_count && <span>{plural(m.report_count, 'report')}</span>}
                          {m?.risk_score != null && <span>Risk score {m.risk_score}</span>}
                        </p>
                        {why && <p className={s.words}>{why}</p>}
                      </div>
                      <State as={REVIEW[m?.review_status ?? 'pending'] ?? stateOf(m?.review_status)} />
                      <div className={s.acts}>
                        {act && (
                          <>
                            {m?.review_status !== 'approved' && <Button size="sm" onClick={() => run(() => adminService.moderateCampaign(c._id, { decision: 'approve' }), 'Marked as looked at')}>{down ? 'Put it back' : 'Looks fine'}</Button>}
                            {!down && (
                              <Button
                                size="sm"
                                variant="danger"
                                onClick={() => setQ({ title: 'Take this campaign down?', text: `“${c.title}” will stop showing on the site. We’ll tell the owner why.`, label: 'Why?', least: 5, action: 'Take it down', danger: true, done: 'Taken down', run: (w) => decide(c, 'reject', w) })}
                              >
                                Take down
                              </Button>
                            )}
                            {!down && c.status === 'active' && (
                              <Button size="sm" variant="secondary" onClick={() => setQ({ title: 'Pause this campaign?', text: `Nobody can give to “${c.title}” until you start it again. We’ll tell the owner why.`, label: 'Why?', least: 5, action: 'Pause it', done: 'Paused', run: pause(c, true) })}>
                                Pause
                              </Button>
                            )}
                            {!down && c.status === 'paused' && (
                              <Button size="sm" variant="secondary" onClick={() => setQ({ title: 'Start this campaign again?', text: `People will be able to give to “${c.title}”, and it gets back the days it lost.`, label: 'Note', action: 'Start it', done: 'Live again', run: pause(c, false) })}>
                                Start again
                              </Button>
                            )}
                            {!down && m?.review_status !== 'flagged' && (
                              <Button size="sm" variant="secondary" onClick={() => setQ({ title: 'Flag this campaign', text: 'It stays live, and moves to the flagged pile.', label: 'What’s wrong?', least: 5, action: 'Flag it', done: 'Flagged', run: (w) => decide(c, 'flag', w) })}>
                                Flag
                              </Button>
                            )}
                            {!down && m?.review_status !== 'escalated' && (
                              <Button size="sm" variant="secondary" onClick={() => setQ({ title: 'Pass this up?', text: 'Someone more senior will decide.', label: 'What should they know?', action: 'Pass it up', done: 'Passed up', run: (w) => decide(c, 'escalate', w) })}>
                                Pass up
                              </Button>
                            )}
                            {!down && c.campaign_type !== 'sharing' && (
                              <Button size="sm" variant="secondary" onClick={() => setUpgrading(c._id)}>
                                Upgrade
                              </Button>
                            )}
                          </>
                        )}
                        <Button size="sm" variant="secondary" onClick={() => setBoosts(c._id)}>
                          See boosts
                        </Button>
                      </div>
                    </li>
                  )
                })}
              </ul>
              <Pager of={pagination} onPage={setPage} />
            </>
          ) : (
            <None>{status === 'pending' ? 'You’ve looked at every campaign.' : 'No campaigns here.'}</None>
          )
        }
      </Load>
      <Ask q={q} onClose={() => setQ(null)} />
      {upgrading && <Upgrade id={upgrading} onClose={() => setUpgrading(null)} />}
      {boosts && <Boosts id={boosts} act={act} onClose={() => setBoosts(null)} />}
    </>
  )
}
