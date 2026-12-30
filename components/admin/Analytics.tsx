'use client'

import { useState } from 'react'
import { useAdminAnalytics, useAdminTimeseries, useAnalyticsRegions } from '@/api/hooks/useAdmin'
import a from '@/components/account/account.module.css'
import { SelectField } from '@/components/account/Field'
import Bars, { Lengths } from '@/components/studio/Bars'
import { cents, day, plural, usd, whole } from '@/components/studio/data'
import { words } from './data'
import { dayLong } from './MoneyReports'
import { Load, None, Pairs, Table, Top } from './parts'
import s from './admin.module.css'

const PERIODS: [string, string][] = [['week', 'The last week'], ['month', 'The last month'], ['quarter', 'The last 3 months'], ['year', 'The last year'], ['all', 'Since we started']]
const CHART_DAYS = 30

/** The server leaves out days when nothing happened; a chart has to show them. */
const everyDay = (rows: { _id: string; value: number }[]) => {
  const by = new Map(rows.map((r) => [r._id.slice(0, 10), r.value]))
  const last = new Date()
  return Array.from({ length: CHART_DAYS }, (_, i) => {
    const key = new Date(last.getTime() - (CHART_DAYS - 1 - i) * 864e5).toISOString().slice(0, 10)
    return { label: day(`${key}T12:00`), full: dayLong(key), value: by.get(key) ?? 0 }
  })
}

export default function Analytics() {
  const [period, setPeriod] = useState('month')
  const [groupBy, setGroupBy] = useState('state')
  const found = useAdminAnalytics(period)
  const series = useAdminTimeseries(CHART_DAYS)
  const regions = useAnalyticsRegions({ groupBy, limit: 20 })
  return (
    <>
      <Top title="Analytics" />
      <div className={s.filters} data-few="">
        <SelectField label="Show" value={period} onChange={setPeriod} options={PERIODS} />
      </div>
      <div className={s.stack} style={{ marginTop: 44 }}>
        <Load from={found} what="these numbers">
          {(d) => (
            <>
              <dl className={a.facts} style={{ marginTop: 0 }}>
                <div>
                  <dt>Given</dt>
                  <dd>{usd(d.donations.gross_dollars)}</dd>
                  <span className={a.soft}>{usd(d.donations.average_donation_dollars)} on average</span>
                </div>
                <div>
                  <dt>People who gave</dt>
                  <dd>{whole(d.users.active_donors_this_period)}</dd>
                  <span className={a.soft}>{plural(d.donations.count, 'donation')}</span>
                </div>
                <div>
                  <dt>New members</dt>
                  <dd>{whole(d.users.new_this_period)}</dd>
                  <span className={a.soft}>{whole(d.users.total)} in all</span>
                </div>
                <div>
                  <dt>What we earned</dt>
                  <dd>{usd(d.revenue.total_platform_revenue_dollars)}</dd>
                  <span className={a.soft}>{usd(d.revenue.sponsorship_fees_dollars)} from sponsors</span>
                </div>
              </dl>
              <div className={s.two}>
                <section>
                  <h2>Campaigns</h2>
                  <Pairs rows={[['New', whole(d.campaigns.new_this_period)], ['Live now', whole(d.campaigns.active)], ['Finished', whole(d.campaigns.completed)], ['Finish rate', `${Math.round(d.campaigns.completion_rate)}%`]]} />
                </section>
                <section>
                  <h2>Sponsors and businesses</h2>
                  <Pairs rows={[['Live sponsorships', whole(d.sponsorships.active)], ['Given by sponsors', usd(d.sponsorships.gross_dollars)], ['Businesses', whole(d.businesses.total)]]} />
                </section>
              </div>
              <section>
                <h2>What people raise money for</h2>
                {d.top_categories.length ? <Lengths format={usd} rows={d.top_categories.map((c) => ({ name: words(c.category), value: c.raised_dollars, note: plural(c.campaigns, 'campaign') }))} /> : <None>Nothing yet.</None>}
              </section>
            </>
          )}
        </Load>
        <Load from={series} what="the daily numbers">
          {(d) => (
            <>
              <section>
                <h2>Money given in the last {CHART_DAYS} days</h2>
                <Bars name="Money given each day" format={(n) => cents(n)} empty={`Nobody has given in the last ${CHART_DAYS} days.`} bars={everyDay(d.donations.map((x) => ({ _id: x._id, value: x.gross_cents })))} />
              </section>
              <section>
                <h2>People who joined in the last {CHART_DAYS} days</h2>
                <Bars name="New members each day" format={whole} empty={`Nobody has joined in the last ${CHART_DAYS} days.`} bars={everyDay(d.signups.map((x) => ({ _id: x._id, value: x.count })))} />
              </section>
            </>
          )}
        </Load>
        <section>
          <div className={s.head}>
            <h2>Around the world</h2>
            <SelectField label="Group by" value={groupBy} onChange={setGroupBy} options={[['country', 'Country'], ['state', 'State'], ['city', 'City']]} />
          </div>
          <Load from={regions} what="places">
            {({ regions: list }) =>
              list.length ? (
                <Table
                  label="Results by place"
                  rows={list}
                  id={(r, i) => `${r.region}${i}`}
                  cols={[
                    { head: 'Place', cell: (r) => r.region || 'Not given' },
                    { head: 'Campaigns', num: true, cell: (r) => whole(r.campaigns) },
                    { head: 'Donations', num: true, cell: (r) => whole(r.donations) },
                    { head: 'Volunteers', num: true, cell: (r) => whole(r.volunteers) },
                    { head: 'Raised', num: true, cell: (r) => usd(r.raised_dollars) },
                    { head: 'Of their goal', num: true, cell: (r) => `${Math.round(r.funding_progress)}%` },
                  ]}
                />
              ) : (
                <None>No places yet.</None>
              )
            }
          </Load>
        </section>
      </div>
    </>
  )
}
