'use client'

import { useSponsorROI } from '@/api/hooks/useAdvancedAnalytics'
import a from '@/components/account/account.module.css'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import Shell, { Failed } from '@/components/rewards/Shell'
import { PageLoader } from '@/components/StatePage'
import { Lengths } from '@/components/studio/Bars'
import { plural, usd, whole } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import { TIERS } from './data'

export default function SponsorResults() {
  return (
    <ProtectedRoute>
      <Inside />
    </ProtectedRoute>
  )
}

const small = (n: number) => (n > 0 && n < 0.01 ? 'Less than 1¢' : `$${n.toFixed(2)}`)
function Inside() {
  const { data: d, isLoading, isError, refetch } = useSponsorROI()
  if (isLoading) return <PageLoader label="Adding up your sponsorships" />
  if (isError && !d) return <Failed what="your sponsorships" retry={refetch} />
  const none = !d || d.investment.sponsorships === 0
  return (
    <Shell
      title={none ? 'Your sponsorships' : `${usd(d.investment.gross_invested_dollars)} sponsored`}
      lead={none ? undefined : `${usd(d.investment.net_to_causes_dollars)} of it went to causes, from ${plural(d.investment.sponsorships, 'sponsorship')}.`}
      back={['/sponsorships', 'Sponsorships']}
    >
      {none ? (
        <div className={st.nothing} style={{ marginTop: 0 }}>
          <h2>You haven’t sponsored yet</h2>
          <p className={a.lead} style={{ marginTop: 0 }}>
            When you do, you’ll see here how many people your name has reached.
          </p>
          <Button as="link" href="/sponsorships" size="xl" variant="gold">
            See the levels
          </Button>
        </div>
      ) : (
        <div className={st.stack}>
          <dl className={a.facts} style={{ marginTop: 0 }}>
            {(
              [
                ['Times you were seen', whole(d.exposure.total_impressions)],
                ['Views of your page', whole(d.exposure.profile_views)],
                ['People in your giveaways', whole(d.exposure.giveaway_reach)],
                ['Cost each time you’re seen', d.roi.cost_per_impression_dollars == null ? 'Not yet' : small(d.roi.cost_per_impression_dollars)],
              ] as const
            ).map(([label, n]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{n}</dd>
              </div>
            ))}
          </dl>
          {d.tier_breakdown.length > 0 && (
            <section>
              <h2>What you’ve sponsored</h2>
              <Lengths format={usd} rows={d.tier_breakdown.map((t) => ({ name: TIERS.find((x) => x.id === t.tier)?.name ?? t.tier, value: t.gross_dollars, note: t.count > 1 ? `${t.count} times` : undefined }))} />
            </section>
          )}
        </div>
      )}
    </Shell>
  )
}
