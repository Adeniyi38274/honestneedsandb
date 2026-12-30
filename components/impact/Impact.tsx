'use client'

import { useRef, useState, type CSSProperties } from 'react'
import { usePublicImpact, useRegionReport } from '@/api/hooks/useAdvancedAnalytics'
import a from '@/components/account/account.module.css'
import { useScrollProgress } from '@/components/landing/useScrollProgress'
import { Failed } from '@/components/rewards/Shell'
import { PageLoader } from '@/components/StatePage'
import { plural, usd, whole } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import type { RegionGroupBy } from '@/types/analytics'
import { needLabel } from '@/utils/campaignFigures'
import s from './impact.module.css'

/** What everyone has done together. Every number comes from the live totals. */
export default function Impact() {
  const { data, isLoading, isError, refetch } = usePublicImpact()
  const ref = useRef<HTMLDivElement>(null)
  useScrollProgress(ref, (p) => ref.current?.style.setProperty('--p', p.toFixed(3)), { start: (h) => h * 0.8, end: () => 0, calm: 0.3 })
  if (isLoading) return <PageLoader label="Adding it all up" />
  if (isError && !data) return <Failed what="the totals" retry={refetch} />
  if (!data) return null
  const causes = [...data.top_causes].filter((c) => c.raised_dollars > 0).sort((x, y) => y.raised_dollars - x.raised_dollars)
  const most = causes[0]?.raised_dollars || 1
  const facts: [string, number][] = [
    ['People who gave', data.total_donors],
    ['Gifts', data.total_donations],
    ['Campaigns that reached their goal', data.campaigns_funded],
    ['Campaigns open now', data.active_campaigns],
    ['Volunteer hours', data.volunteer_hours_logged],
    ['Businesses helping', data.partner_businesses],
  ]
  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <header className={s.lead}>
          <div>
            <h1 data-words="">What neighbors have done together</h1>
            {data.total_raised_dollars > 0 ? (
              <>
                <strong className={s.total}>{usd(data.total_raised_dollars)}</strong>
                <p className={a.lead}>given directly to people who asked for help</p>
              </>
            ) : (
              <p className={a.lead}>The first gifts will be counted here.</p>
            )}
            <div className={a.buttons} style={{ marginTop: 28 }}>
              <Button as="link" href="/campaigns" size="xl" variant="gold">
                Help someone today
              </Button>
            </div>
          </div>
          {causes.length > 0 && (
            <div ref={ref} className={s.city} aria-hidden="true">
              <ul>
                {causes.slice(0, 9).map((c) => (
                  <li key={c.category} style={{ '--h': c.raised_dollars / most } as CSSProperties}>
                    <i />
                    <i />
                    <i />
                    <i />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </header>
        <div className={st.stack}>
          <dl className={a.facts} style={{ marginTop: 0 }}>
            {facts
              .filter(([, n]) => n > 0)
              .map(([label, n]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{whole(n)}</dd>
                </div>
              ))}
          </dl>
          {causes.length > 0 && (
            <section>
              <h2>Where the money went</h2>
              <ul className={st.lengths}>
                {causes.map((c) => (
                  <li key={c.category}>
                    <p>
                      <span>{needLabel(c.category)}</span>
                      <strong>{usd(c.raised_dollars)}</strong>
                    </p>
                    <i style={{ '--w': c.raised_dollars / most } as CSSProperties} />
                  </li>
                ))}
              </ul>
            </section>
          )}
          <Regions />
        </div>
      </div>
    </div>
  )
}

const BY: [RegionGroupBy, string][] = [
  ['state', 'By state'],
  ['city', 'By city'],
  ['country', 'By country'],
]
function Regions() {
  const [by, setBy] = useState<RegionGroupBy>('state')
  const [all, setAll] = useState(false)
  const { data, isLoading, isError, refetch } = useRegionReport({ groupBy: by, limit: 50 })
  const rows = [...(data?.regions ?? [])].filter((r) => r.region).sort((x, y) => y.raised_dollars - x.raised_dollars)
  const most = rows[0]?.raised_dollars || 1
  return (
    <section>
      <div className={st.headRow}>
        <h2>Around the country</h2>
        <div className={st.pills}>
          {BY.map(([id, name]) => (
            <button
              key={id}
              type="button"
              aria-pressed={by === id}
              onClick={() => {
                setBy(id)
                setAll(false)
              }}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
      {isLoading ? (
        <PageLoader label="Loading places" />
      ) : isError && !data ? (
        <Failed what="these places" retry={refetch} />
      ) : rows.length === 0 ? (
        <p className={st.none}>No campaign has shared its location yet.</p>
      ) : (
        <>
          <ul className={st.lengths}>
            {(all ? rows : rows.slice(0, 8)).map((r) => (
              <li key={r.region}>
                <p>
                  <span>{r.region}</span>
                  <strong>{usd(r.raised_dollars)}</strong>
                </p>
                <i style={{ '--w': r.raised_dollars / most } as CSSProperties} />
                <small>{[plural(r.campaigns, 'campaign'), plural(r.donations, 'gift'), r.volunteers > 0 && plural(r.volunteers, 'volunteer')].filter(Boolean).join(', ')}</small>
              </li>
            ))}
          </ul>
          {rows.length > 8 && !all && (
            <Button size="lg" variant="secondary" onClick={() => setAll(true)} style={{ marginTop: 30 }}>
              Show all {rows.length}
            </Button>
          )}
        </>
      )}
    </section>
  )
}
