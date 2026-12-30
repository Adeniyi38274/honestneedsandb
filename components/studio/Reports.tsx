'use client'

import { useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { BarChart3, Download, Trophy } from 'lucide-react'
import a from '@/components/account/account.module.css'
import StatePage, { PageLoader } from '@/components/StatePage'
import { Button } from '@/components/ui/Button'
import { channelName } from '@/utils/campaignFigures'
import Bars, { Lengths } from './Bars'
import { day, plural, usd, useMetrics, whole } from './data'
import s from './studio.module.css'

const RANGES = [7, 30, 90, 365]
const long = (at: string) => new Date(at).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })

/** Joins days into weeks when there are too many to read as single bars. */
function group<T extends { date: string }>(days: T[], value: (d: T) => number) {
  const size = days.length > 200 ? 30 : days.length > 45 ? 7 : 1
  if (size === 1) return days.map((d) => ({ label: day(d.date), full: long(d.date), value: value(d) }))
  const out = []
  for (let i = 0; i < days.length; i += size) {
    const part = days.slice(i, i + size)
    out.push({ label: day(part[0].date), full: `${day(part[0].date)} to ${day(part[part.length - 1].date)}`, value: part.reduce((n, d) => n + value(d), 0) })
  }
  return out
}

/** Saves rows as a spreadsheet file. Cells that could run as a formula are made plain. */
export function saveCsv(name: string, rows: (string | number)[][]) {
  const cell = (v: string | number) => {
    const text = typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? `'${v}` : String(v)
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
  }
  const url = URL.createObjectURL(new Blob([rows.map((r) => r.map(cell).join(',')).join('\n')], { type: 'text/csv' }))
  Object.assign(document.createElement('a'), { href: url, download: name }).click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export default function Reports() {
  const [range, setRange] = useState(30)
  const [what, setWhat] = useState<'money' | 'shares'>('money')
  const { data: m, isLoading, isError, isPlaceholderData, refetch } = useMetrics(range)
  if (isLoading) return <PageLoader label="Adding up your numbers" />
  if (isError || !m)
    return (
      <StatePage sign={<BarChart3 size={64} />} title="We couldn’t load your reports" actions={<Button size="lg" onClick={() => refetch()}>Try again</Button>}>
        Check your connection, then try again.
      </StatePage>
    )

  const bars =
    what === 'money'
      ? [...group(m.days, (d) => d.amount), ...(range <= 30 ? m.forecast.map((f) => ({ label: day(f.date), full: long(f.date), value: f.amount, guess: true })) : [])]
      : group(m.days, (d) => d.shares)
  const figures = [
    { name: 'Raised', value: usd(m.raised), change: m.growth.raised },
    { name: 'Gifts', value: whole(m.donations), change: m.growth.donations },
    { name: 'People who gave', value: whole(m.supporters), change: m.growth.supporters },
    { name: 'Average gift', value: usd(m.average) },
    { name: 'Shares', value: whole(m.shares), change: m.growth.shares },
    { name: 'Visits from shares', value: whole(m.clicks) },
  ]

  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <header className={s.headRow} style={{ padding: '16px 0 28px' }}>
          <h1>Reports</h1>
          <Button
            variant="secondary"
            size="lg"
            icon={Download}
            disabled={m.days.length === 0}
            onClick={() => saveCsv(`honest-need-last-${range}-days.csv`, [['Date', 'Raised ($)', 'Gifts', 'Shares'], ...m.days.map((d) => [d.date, d.amount, d.donations, d.shares])])}
          >
            Save as a spreadsheet
          </Button>
        </header>
        <div className={s.pills} role="group" aria-label="How far back">
          {RANGES.map((r) => (
            <button key={r} type="button" aria-pressed={range === r} onClick={() => setRange(r)}>
              {r === 365 ? 'A year' : `${r} days`}
            </button>
          ))}
        </div>

        <div className={`${s.stack} ${s.fade}`} data-stale={isPlaceholderData || undefined}>
          <section>
            <dl className={`${a.facts} ${s.six}`}>
              {figures.map((f) => (
                <div key={f.name}>
                  <dt>{f.name}</dt>
                  <dd>{f.value}</dd>
                  {f.change != null && Math.abs(f.change) >= 0.5 && (
                    <small className={s.change}>
                      {f.change > 0 ? 'Up' : 'Down'} {Math.abs(Math.round(f.change))}% on the {range === 365 ? 'year' : `${range} days`} before
                    </small>
                  )}
                </div>
              ))}
            </dl>
          </section>

          <section>
            <div className={s.headRow}>
              <h2>{what === 'money' ? 'Donations over time' : 'Shares over time'}</h2>
              <div className={s.pills} role="group" aria-label="Show">
                <button type="button" aria-pressed={what === 'money'} onClick={() => setWhat('money')}>
                  Donations
                </button>
                <button type="button" aria-pressed={what === 'shares'} onClick={() => setWhat('shares')}>
                  Shares
                </button>
              </div>
            </div>
            <Bars bars={bars} name={what === 'money' ? 'Donations over time' : 'Shares over time'} format={what === 'money' ? usd : (n) => plural(Math.round(n), 'share')} empty={`No ${what === 'money' ? 'donations' : 'shares'} in this time.`} />
            {what === 'money' && range <= 30 && m.forecast.length > 0 && <p className={a.soft}>Striped bars are a guess from your recent donations, not a promise.</p>}
          </section>

          {m.top.length > 0 && (
            <section>
              <h2>Which campaigns raised it</h2>
              <ol className={s.podium}>
                {[...m.top].sort((x, y) => y.raised - x.raised).slice(0, 3).map((c, i) => (
                  <li key={c.id} style={{ '--place': i } as CSSProperties}>
                    <Link href={`/campaigns/${c.id}/analytics`}>
                      {i === 0 && <Trophy size={26} aria-hidden />}
                      <strong>{usd(c.raised)}</strong>
                      <span>{c.title}</span>
                      <small>{plural(c.donors, 'gift')}</small>
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {m.channels.length > 0 && (
            <section>
              <h2>Where sharing worked</h2>
              <Lengths format={usd} rows={[...m.channels].sort((x, y) => y.raised - x.raised).map((c) => ({ name: channelName(c.name), value: c.raised, note: `${plural(c.shares, 'share')} led to ${plural(c.donations, 'gift')}` }))} />
            </section>
          )}

          {m.hours.some((h) => h.value > 0) && (
            <section>
              <h2>When people respond</h2>
              <p className={a.lead}>Darker means more activity. Post your updates and shares around these times.</p>
              <Hours hours={m.hours} />
            </section>
          )}

          {m.advice.length > 0 && (
            <section>
              <h2>Things to try</h2>
              <ul className={a.rows}>
                {m.advice.map((r) => (
                  <li key={r.id} className={s.advice}>
                    <h3>{r.title}</h3>
                    <p>{r.description}</p>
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

const NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const PARTS = [
  [0, 'Night'],
  [6, 'Morning'],
  [12, 'Afternoon'],
  [18, 'Evening'],
] as const

/** Days down the side, parts of the day across: few enough squares to read on a phone. */
function Hours({ hours }: { hours: { day: number; hour: number; value: number }[] }) {
  const sum = (d: number, from: number) => hours.filter((h) => h.day === d && h.hour >= from && h.hour < from + 6).reduce((n, h) => n + h.value, 0)
  const cells = NAMES.map((_, d) => PARTS.map(([from]) => sum(d, from)))
  const most = Math.max(...cells.flat(), 1)
  return (
    <table className={s.hours}>
      <thead>
        <tr>
          <td />
          {PARTS.map(([from, name]) => (
            <th key={from} scope="col">
              {name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {NAMES.map((name, d) => (
          <tr key={name}>
            <th scope="row">
              <abbr title={name}>{name.slice(0, 3)}</abbr>
            </th>
            {cells[d].map((v, i) => {
              const step = v === 0 ? 0 : Math.ceil((v / most) * 4)
              return (
                <td key={i} data-step={step} title={`${name}, ${PARTS[i][1].toLowerCase()}: ${whole(v)}`}>
                  {v > 0 ? whole(v) : ''}
                </td>
              )
            })}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
