'use client'

import { useRef, useState, type CSSProperties } from 'react'
import { CloudOff, HeartHandshake } from 'lucide-react'
import { useDonorAnalytics } from '@/api/hooks/useAdvancedAnalytics'
import a from '@/components/account/account.module.css'
import { useScrollProgress } from '@/components/landing/useScrollProgress'
import StatePage, { PageLoader } from '@/components/StatePage'
import Bars from '@/components/studio/Bars'
import { plural, usd } from '@/components/studio/data'
import { saveCsv } from '@/components/studio/Reports'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import type { AnalyticsPeriod, DonorAnalytics } from '@/types/analytics'
import { needLabel } from '@/utils/campaignFigures'
import GiveNav from './GiveNav'
import s from './give.module.css'

const PERIODS: [AnalyticsPeriod, string][] = [
  ['month', '30 days'],
  ['quarter', '3 months'],
  ['year', 'A year'],
  ['all', 'All time'],
]
const COLORS = ['#0f7a50', '#d99a0b', '#a8442f', '#1a9d93', '#84488f', '#93a599']

/** The biggest causes on their own, and the rest together, so every color stays readable. */
function causesOf(data: DonorAnalytics) {
  const sorted = data.by_category.filter((c) => c.total_dollars > 0).sort((x, y) => y.total_dollars - x.total_dollars)
  const top = sorted.slice(0, 5).map((c) => ({ name: needLabel(c.category) || 'Other', dollars: c.total_dollars, gifts: c.donations }))
  const rest = sorted.slice(5)
  if (rest.length) top.push({ name: 'Everything else', dollars: rest.reduce((n, c) => n + c.total_dollars, 0), gifts: rest.reduce((n, c) => n + c.donations, 0) })
  const total = top.reduce((n, c) => n + c.dollars, 0)
  return top.map((c, i) => ({ ...c, share: c.dollars / total, color: COLORS[rest.length && i === 5 ? 5 : i] }))
}

const monthName = (m: string, style: 'short' | 'long') => {
  const [y, mo] = m.split('-').map(Number)
  if (!y || !mo) return m
  return new Date(y, mo - 1, 1).toLocaleDateString('en-US', style === 'long' ? { month: 'long', year: 'numeric' } : { month: 'short' })
}

/** The API skips months with no gifts. They are put back so the gaps show. */
function monthsOf(data: DonorAnalytics) {
  const byMonth = new Map(data.monthly_timeline.map((m) => [m.month, m.total_dollars]))
  const keys = [...byMonth.keys()].sort()
  const first = keys[0]?.split('-').map(Number)
  if (!first?.[1]) return []
  const now = new Date()
  const from = Math.max(first[0] * 12 + first[1] - 1, now.getFullYear() * 12 + now.getMonth() - 23)
  const out = []
  for (let n = from; n <= now.getFullYear() * 12 + now.getMonth(); n++) {
    const key = `${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, '0')}`
    out.push({ label: monthName(key, 'short'), full: `in ${monthName(key, 'long')}`, value: byMonth.get(key) ?? 0 })
  }
  return out
}

function Layers({ causes }: { causes: ReturnType<typeof causesOf> }) {
  const box = useRef<HTMLDivElement>(null)
  useScrollProgress(box, (p) => box.current?.style.setProperty('--p', String(p)), { start: (h) => h * 0.9, end: (h) => h * 0.3, calm: 0.6 })
  const tall = 250
  // Even a small cause gets a slab thick enough to see. The exact figures are in the list.
  const raw = causes.map((c) => Math.max(0.05, c.share))
  const whole = raw.reduce((n, h) => n + h, 0)
  const slabs = causes.map((c, i) => ({ ...c, h: (raw[i] / whole) * tall }))
  return (
    <div ref={box} className={s.scene} aria-hidden="true">
      <div className={s.layers} style={{ '--tall': `${tall}px` } as CSSProperties}>
        {slabs.map((c, i) => (
          <div key={c.name} className={s.layer} style={{ '--c': c.color, '--h': `${c.h}px`, '--from': `${slabs.slice(0, i).reduce((n, x) => n + x.h, 0)}px`, '--i': i } as CSSProperties}>
            <i />
            <i />
            <i />
          </div>
        ))}
      </div>
    </div>
  )
}

/** What someone's giving adds up to: by cause, by month and by year. */
export default function Giving() {
  const [period, setPeriod] = useState<AnalyticsPeriod>('all')
  const { data, isLoading, isError, refetch, isFetching } = useDonorAnalytics(period)

  if (isLoading && !data) return <PageLoader label="Adding up your giving" />
  if (isError || !data)
    return (
      <StatePage sign={<CloudOff size={64} />} title="We couldn’t add up your giving" actions={<Button size="lg" isLoading={isFetching} onClick={() => refetch()}>Try again</Button>}>
        Check your connection, then try again.
      </StatePage>
    )
  const sum = data.summary
  if (sum.total_donations === 0 && period === 'all')
    return (
      <StatePage sign={<HeartHandshake size={64} />} title="Nothing to add up yet" actions={<Button as="link" href="/campaigns" size="xl" variant="gold">Find someone to help</Button>}>
        After your first gift arrives, you’ll see where your money went and how it adds up over the years.
      </StatePage>
    )
  const causes = causesOf(data)
  const months = monthsOf(data)
  const years = [...data.tax_year_summary].sort((x, y) => y.year - x.year)
  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <GiveNav />
        <header className={s.lead}>
          <div>
            <div className={st.pills} role="group" aria-label="Period">
              {PERIODS.map(([key, label]) => (
                <button key={key} type="button" aria-pressed={period === key} onClick={() => setPeriod(key)}>
                  {label}
                </button>
              ))}
            </div>
            <h1 style={{ marginTop: 28 }}>{usd(sum.total_donated_dollars)}</h1>
            <p className={a.lead}>
              {sum.total_donations === 0
                ? 'You didn’t give in this time.'
                : `${plural(sum.total_donations, 'gift')} to ${plural(sum.campaigns_supported, 'campaign')}. Your usual gift is about ${usd(sum.average_donation_dollars)}, and your largest was ${usd(sum.largest_donation_dollars)}.`}
            </p>
          </div>
          {causes.length > 0 && <Layers causes={causes} />}
        </header>

        <div className={st.stack}>
        {causes.length > 0 && (
          <section>
            <h2>Where it went</h2>
            <ul className={s.causes}>
              {causes.map((c) => (
                <li key={c.name}>
                  <i style={{ '--c': c.color } as CSSProperties} />
                  <span>
                    {c.name}
                    <small>
                      {plural(c.gifts, 'gift')}, {Math.max(1, Math.round(c.share * 100))}% of your giving
                    </small>
                  </span>
                  <strong>{usd(c.dollars)}</strong>
                </li>
              ))}
            </ul>
          </section>
        )}

        {months.length > 1 && (
          <section>
            <h2>Month by month</h2>
            <Bars bars={months} unit="month" name="Given each month" format={usd} empty="No gifts in this time." />
          </section>
        )}

        {years.length > 0 && (
          <section>
            <div className={st.headRow}>
              <h2>By year</h2>
              <Button
                variant="secondary"
                onClick={() => saveCsv('my-giving-by-year.csv', [['Year', 'Gifts', 'Total ($)'], ...years.map((y) => [y.year, y.donations, y.total_dollars])])}
              >
                Save as a spreadsheet
              </Button>
            </div>
            <ul className={s.causes}>
              {years.map((y) => (
                <li key={y.year} style={{ gridTemplateColumns: 'minmax(0, 1fr) auto' }}>
                  <span>
                    {y.year}
                    <small>{plural(y.donations, 'gift')}</small>
                  </span>
                  <strong>{usd(y.total_dollars)}</strong>
                </li>
              ))}
            </ul>
            <p className={a.lead}>Gifts to a person usually can’t be deducted from your taxes. Ask a tax adviser if you’re unsure.</p>
          </section>
        )}
        </div>
      </div>
    </div>
  )
}
