'use client'

import Link from 'next/link'
import { HandCoins } from 'lucide-react'
import a from '@/components/account/account.module.css'
import StatePage, { PageLoader } from '@/components/StatePage'
import { Button } from '@/components/ui/Button'
import { cents, plural, usd, useMetrics, useMine, usePending, useRefunds, when } from './data'
import { Refunds, ToConfirm } from './Queues'
import { Lengths } from './Bars'
import s from './studio.module.css'

/** Money coming in: what to check, what to answer, and what has arrived. */
export default function Donations() {
  const mine = useMine()
  const all = mine.data?.campaigns ?? []
  const open = all.filter((c) => c.status !== 'draft')
  const pending = usePending(open)
  const refunds = useRefunds(open)
  const metrics = useMetrics(365)
  if (mine.isLoading) return <PageLoader label="Counting your donations" />
  if (mine.isError)
    return (
      <StatePage sign={<HandCoins size={64} />} title="We couldn’t load your donations" actions={<Button size="lg" onClick={() => mine.refetch()}>Try again</Button>}>
        Check your connection, then try again.
      </StatePage>
    )
  const paid = all.filter((c) => c.raised > 0).sort((x, y) => y.raised - x.raised)
  const gifts = metrics.data?.gifts ?? []
  const waiting = pending.rows.reduce((n, d) => n + d.amount_cents, 0)

  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <header style={{ padding: '16px 0 8px' }}>
          <h1>Donations</h1>
          <dl className={a.facts}>
            <div>
              <dt>Received</dt>
              <dd>{cents(paid.reduce((n, c) => n + c.raised, 0))}</dd>
            </div>
            <div>
              <dt>To confirm</dt>
              <dd>{cents(waiting)}</dd>
            </div>
            <div>
              <dt>Refunds to answer</dt>
              <dd>{refunds.rows.length}</dd>
            </div>
          </dl>
        </header>
        <div className={s.stack} style={{ marginTop: 72 }}>
          <section>
            <h2>Did these arrive?</h2>
            <p className={a.lead}>People pay you directly, so only you can tell. A gift counts toward your total once you’ve confirmed it.</p>
            {pending.failed && <p className={a.problem} style={{ marginTop: 20 }}>Some donations didn’t load. We’ll keep trying.</p>}
            {pending.rows.length ? <ToConfirm rows={pending.rows} /> : <p className={s.none}>{pending.loading ? 'Looking for new donations' : 'Nothing to check right now.'}</p>}
          </section>
          {refunds.rows.length > 0 && (
            <section>
              <h2>Refunds to answer</h2>
              <Refunds rows={refunds.rows} />
            </section>
          )}
          {paid.length > 0 && (
            <section>
              <h2>Received by campaign</h2>
              <Lengths format={cents} rows={paid.map((c) => ({ name: c.title, value: c.raised, note: `${plural(c.donors, 'gift')}${c.goal ? `, ${Math.round((c.raised / c.goal) * 100)}% of the goal` : ''}` }))} />
            </section>
          )}
          {gifts.length > 0 && (
            <section>
              <h2>Latest gifts</h2>
              <ul className={a.rows}>
                {gifts.map((g) => (
                  <li key={g.id}>
                    {g.campaignId ? (
                      <Link className={a.row} href={`/campaigns/${g.campaignId}/analytics`}>
                        <Gift {...g} />
                      </Link>
                    ) : (
                      <div className={a.row}>
                        <Gift {...g} />
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}

const Gift = ({ campaign, at, amount }: { campaign?: string; at: string; amount?: number }) => (
  <>
    <span>
      {campaign ?? 'Your campaign'}
      <small>{when(at)}</small>
    </span>
    {amount != null && <em>{usd(amount)}</em>}
  </>
)
