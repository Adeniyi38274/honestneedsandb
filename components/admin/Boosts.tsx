'use client'

import { useState } from 'react'
import { useAdminRefresh, useCampaignSupportBoosts } from '@/api/hooks/useAdmin'
import { adminService, type SupportBoostRecord } from '@/api/services/adminService'
import { Modal } from '@/components/Modal'
import { plural, when } from '@/components/studio/data'
import { Button } from '@/components/ui/Button'
import { words, type Tone } from './data'
import { Ask, Load, None, Pager, State, type Question } from './parts'
import s from './admin.module.css'

const who = (b: SupportBoostRecord['booster_id']) => (typeof b === 'object' && (b?.display_name || b?.email)) || 'Someone'
const state = (b: SupportBoostRecord): [string, Tone] => (b.revoked_at ? ['Taken away', 'bad'] : b.counts_toward_score ? ['Counts', 'good'] : ['Not counted', ''])

/** Who boosted a campaign, and a way to remove boosts that look fake. */
export default function Boosts({ id, act, onClose }: { id: string; act: boolean; onClose: () => void }) {
  const [page, setPage] = useState(1)
  const [q, setQ] = useState<Question | null>(null)
  const found = useCampaignSupportBoosts(id, { page, limit: 25 })
  const refresh = useAdminRefresh()
  if (q) return <Ask q={q} onClose={() => setQ(null)} />
  return (
    <Modal isOpen onClose={onClose} title="Community boosts">
      <Load from={found} what="these boosts">
        {({ campaign, boosts, pagination }) => (
          <>
            <p style={{ margin: 0 }}>
              “{campaign.title}” scores {campaign.community_boost_score} from {plural(campaign.community_boost_count, 'person', 'people')}. Many boosts from one network can be a sign of cheating.
            </p>
            {boosts.length ? (
              <ul className={s.list} style={{ listStyle: 'none', padding: 0 }}>
                {boosts.map((b) => (
                  <li key={b._id} className={s.item}>
                    <div>
                      <strong>{who(b.booster_id)}</strong>
                      <p className={s.meta}>
                        <span>{when(b.created_at)}</span>
                        <span>Trust {b.trust_weight}</span>
                        {b.ip_hash && <span>Network {b.ip_hash.slice(0, 6)}</span>}
                      </p>
                      {(b.revoked_reason || b.suppressed_reason) && <p>{b.revoked_reason || words(b.suppressed_reason)}</p>}
                    </div>
                    <State as={state(b)} />
                    {act && !b.revoked_at && b.counts_toward_score && (
                      <div className={s.acts}>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() =>
                            setQ({ title: 'Take this boost away?', text: `${who(b.booster_id)}’s boost stops counting, and the campaign’s score goes down straight away.`, label: 'Why?', least: 5, action: 'Take it away', danger: true, done: 'Boost taken away', run: (w) => adminService.revokeSupportBoost(b._id, w).then(refresh) })
                          }
                        >
                          Take away
                        </Button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <None>Nobody has boosted this campaign.</None>
            )}
            <Pager of={pagination} onPage={setPage} />
          </>
        )}
      </Load>
    </Modal>
  )
}
