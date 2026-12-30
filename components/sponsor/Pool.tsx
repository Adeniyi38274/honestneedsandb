'use client'

import { useRef, type CSSProperties } from 'react'
import { useQuery } from '@tanstack/react-query'
import a from '@/components/account/account.module.css'
import { useScrollProgress } from '@/components/landing/useScrollProgress'
import { Failed } from '@/components/rewards/Shell'
import { PageLoader } from '@/components/StatePage'
import { cents, plural, when } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import v from '@/components/volunteer/volunteer.module.css'
import { apiClient } from '@/lib/api'
import s from './sponsor.module.css'

// Matches UpgradePortalService.getPortalSnapshot() on the server.
interface Snapshot {
  pool: { available_cents: number; default_grant_cents: number; campaigns_fundable_now: number }
  queue: { total_open: number; items: { request_id: string; campaign_title: string; message: string | null; is_veteran: boolean; created_at: string }[] }
}

/** Shared money that pays for campaign upgrades, and who is waiting for it. */
export default function Pool() {
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ['upgrade-portal'], queryFn: async () => (await apiClient.get<{ data: Snapshot }>('/upgrade-portal')).data.data, refetchInterval: 30_000 })
  if (isLoading) return <PageLoader label="Counting the pool" />
  if (!data) return <Failed what="the sponsorship pool" retry={refetch} />
  const { pool, queue } = data
  const n = pool.campaigns_fundable_now
  const empty = pool.available_cents <= 0
  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <header className={s.lead}>
          <div>
            <h1>{empty ? 'The pool is empty today' : `${cents(pool.available_cents)} ready to share`}</h1>
            <p className={a.lead}>
              We add money to this pool as sponsors and our team put it in. It pays to upgrade campaigns, so their owners can reward people for sharing without spending their own money.{' '}
              {n > 0 ? `Right now it could pay for ${plural(n, 'campaign')}, at ${cents(pool.default_grant_cents)} each.` : `Each upgrade takes ${cents(pool.default_grant_cents)}.`}
            </p>
            <div className={a.buttons} style={{ marginTop: 28 }}>
              <Button as="link" href="/sponsorships" size="xl" variant="gold">
                Become a sponsor
              </Button>
              <Button as="link" href="/upgrade-requests/new" size="xl" variant="secondary">
                Ask for an upgrade
              </Button>
            </div>
          </div>
          <Coins n={n} />
        </header>
        <div className={s.sections}>
          {empty && (
            <blockquote className={s.quote}>
              “If you’re reading ‘waiting for sponsorships’, that’s not a bug — it’s the honest status. The pool is empty today, and I’ll add to it myself when I can. Every campaign below gets upgraded as the pool refills, oldest first, veterans first.”
              <footer>A note from the founder</footer>
            </blockquote>
          )}
          <section>
            <h2>Who’s next</h2>
            <p className={a.lead} style={{ marginBottom: 26 }}>
              Veterans come first, then whoever has waited longest.
            </p>
            {queue.items.length === 0 ? (
              <p className={st.none}>Nobody is waiting. If you run a campaign, yours would be first.</p>
            ) : (
              <>
                <ol className={s.queue}>
                  {queue.items.map((x, i) => (
                    <li key={x.request_id} data-rise="">
                      <b>{i + 1}</b>
                      <strong>
                        {x.campaign_title}{' '}
                        {x.is_veteran && (
                          <span className={v.state} data-tone="good">
                            Veteran
                          </span>
                        )}
                      </strong>
                      <small>Asked {when(x.created_at)}</small>
                      {x.message && <p>{x.message}</p>}
                    </li>
                  ))}
                </ol>
                {queue.total_open > queue.items.length && (
                  <p className={a.soft} style={{ marginTop: 18 }}>
                    And {plural(queue.total_open - queue.items.length, 'more campaign')}.
                  </p>
                )}
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}

/** One coin for each campaign the pool could pay for, up to ten. */
function Coins({ n }: { n: number }) {
  const ref = useRef<HTMLDivElement>(null)
  useScrollProgress(ref, (p) => ref.current?.style.setProperty('--p', p.toFixed(3)), { start: (h) => h * 0.9, end: () => 0, calm: 0.4 })
  const stack = Math.min(n, 10)
  const layers = stack * 5
  return (
    <div ref={ref} className={s.coins} aria-hidden="true">
      <div style={{ '--n': stack } as CSSProperties}>
        {stack === 0 ? <i data-floor="" style={{ '--z': 0 } as CSSProperties} /> : <i data-shade="" />}
        {Array.from({ length: layers }, (_, i) => {
          const last = i === layers - 1
          const edge = i % 5 === 4
          return (
            <i key={i} data-top={last || undefined} style={{ '--z': (i + 1) * 0.32, background: last ? undefined : edge ? '#a87408' : '#e0a21a' } as CSSProperties}>
              {last && <b>{n}</b>}
            </i>
          )
        })}
      </div>
    </div>
  )
}
