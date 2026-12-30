'use client'

import { useState } from 'react'
import { Download } from 'lucide-react'
import { toast } from 'react-toastify'
import { useBusinessImpact } from '@/api/hooks/useAdvancedAnalytics'
import { useBusinessAnalytics, useCsrReport } from '@/api/hooks/useBusiness'
import { businessService } from '@/api/services/businessService'
import a from '@/components/account/account.module.css'
import { Field } from '@/components/account/Field'
import { Failed } from '@/components/rewards/Shell'
import { PageLoader } from '@/components/StatePage'
import Bars, { Lengths } from '@/components/studio/Bars'
import { cents, plural, usd, whole } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import { getApiErrorMessage } from '@/lib/api'
import type { OwnBusinessProfile } from '@/types/business'
import { APPLIED } from './data'
import s from './business.module.css'

/** Months arrive as 2026-05. Anything else is shown as it came. */
const month = (key: string, style: 'short' | 'long') => {
  const m = key.match(/^(\d{4})-(\d{2})/)
  return m ? new Date(+m[1], +m[2] - 1).toLocaleDateString('en-US', style === 'short' ? { month: 'short' } : { month: 'long', year: 'numeric' }) : key
}

export default function Results({ b }: { b: OwnBusinessProfile }) {
  const work = useBusinessAnalytics()
  const impact = useBusinessImpact(b.id)
  if (work.isLoading || impact.isLoading) return <PageLoader label="Adding up your results" />
  if (!work.data && !impact.data)
    return (
      <Failed
        what="your results"
        retry={() => {
          void work.refetch()
          void impact.refetch()
        }}
      />
    )
  const w = work.data
  const i = impact.data
  const facts: [string, string | undefined, string?][] = [
    ['People reached', i && whole(i.impact_summary.people_reached)],
    ['Page views', w ? whole(w.profile_views) : i && whole(i.impact_summary.profile_views)],
    ['Volunteer hours', w && whole(w.volunteer.total_hours_logged)],
    ['People who applied', w && whole(w.volunteer.applications_total)],
    ['Giveaway entries', w ? whole(w.giveaways.total_entries) : i && whole(i.giveaways.total_entries)],
    ['Prizes sent', i && whole(i.impact_summary.prizes_fulfilled), i && i.giveaways.prize_value_dollars > 0 ? `Worth ${usd(i.giveaways.prize_value_dollars)}` : undefined],
  ]
  const answers = Object.entries(w?.volunteer.applications_by_status ?? {}).filter(([, n]) => n > 0)
  return (
    <>
      <header>
        <h1>{i && i.impact_summary.total_contributed_dollars > 0 ? `${usd(i.impact_summary.total_contributed_dollars)} given` : 'Your results'}</h1>
        <p className={a.lead}>
          {i && i.sponsorships.count > 0
            ? `${plural(i.sponsorships.count, 'sponsorship')} worth ${usd(i.sponsorships.gross_dollars)}, with ${usd(i.sponsorships.net_to_causes_dollars)} of it going to causes.`
            : 'What your sponsorships, volunteer jobs and giveaways have done.'}
        </p>
      </header>
      <dl className={`${a.facts} ${st.six}`} style={{ marginTop: 0 }}>
        {facts
          .filter(([, n]) => n !== undefined)
          .map(([label, n, note]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{n}</dd>
              {note && <span className={st.change}>{note}</span>}
            </div>
          ))}
      </dl>
      {i ? (
        <section>
          <h2>Sponsorships by month</h2>
          <Bars
            name="Money given in sponsorships, by month"
            unit="month"
            format={usd}
            empty="You haven’t sponsored anything yet."
            bars={i.contribution_timeline.map((t) => ({ label: month(t.month, 'short'), full: month(t.month, 'long'), value: t.gross_dollars }))}
          />
        </section>
      ) : (
        <p className={a.problem} role="alert">
          We couldn’t load your sponsorships.{' '}
          <button type="button" onClick={() => impact.refetch()} style={{ border: 0, padding: 0, background: 'none', color: 'inherit', font: 'inherit', fontWeight: 600, textDecoration: 'underline', cursor: 'pointer' }}>
            Try again
          </button>
        </p>
      )}
      {answers.length > 0 && (
        <section>
          <h2>People who applied for your jobs</h2>
          <Lengths format={whole} rows={answers.map(([status, n]) => ({ name: APPLIED[status as keyof typeof APPLIED]?.[0] ?? status, value: n })).sort((x, y) => y.value - x.value)} />
        </section>
      )}
      <Report />
    </>
  )
}

/** A summary for any stretch of time, to read here or keep as a spreadsheet. */
function Report() {
  const [range, setRange] = useState({ from: '', to: '' })
  const backwards = !!range.from && !!range.to && range.to < range.from
  const opts = { from: range.from || undefined, to: range.to || undefined }
  const { data, isFetching, isError, refetch } = useCsrReport(opts, !backwards)
  const [saving, setSaving] = useState(false)
  const download = async () => {
    setSaving(true)
    try {
      const url = URL.createObjectURL(await businessService.downloadCsrCsv(opts))
      const link = document.createElement('a')
      link.href = url
      link.download = 'giving-report.csv'
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (e) {
      toast.error(getApiErrorMessage(e, 'The report didn’t download. Try again.'))
    } finally {
      setSaving(false)
    }
  }
  const x = data?.summary
  return (
    <section>
      <h2>Your giving report</h2>
      <p className={a.lead}>Leave the dates empty to count everything.</p>
      <div className={s.dates}>
        <Field label="From" type="date" max={range.to || undefined} value={range.from} onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))} />
        <Field label="To" type="date" min={range.from || undefined} value={range.to} onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))} />
        <Button size="xl" variant="secondary" icon={<Download size={20} />} isLoading={saving} disabled={backwards || !x} onClick={download}>
          Download spreadsheet
        </Button>
      </div>
      {backwards ? (
        <p className={a.problem} role="alert" style={{ marginTop: 24 }}>
          The second date needs to be after the first.
        </p>
      ) : isError && !x ? (
        <Failed what="your report" retry={refetch} />
      ) : !x ? (
        <PageLoader label="Writing your report" />
      ) : (
        <dl className={`${a.facts} ${st.six} ${st.fade}`} data-stale={isFetching || undefined}>
          {(
            [
              ['Given in all', cents(x.total_contribution_cents)],
              ['Campaigns sponsored', whole(x.campaigns_sponsored)],
              ['Prizes sent', whole(x.prizes_sent), x.giveaway_value_cents > 0 ? `Worth ${cents(x.giveaway_value_cents)}` : ''],
              ['People who entered', whole(x.giveaway_entrants_reached)],
              ['Volunteers', whole(x.volunteers_engaged)],
              ['Volunteer hours', whole(x.volunteer_hours_enabled)],
            ] as [string, string, string?][]
          ).map(([label, n, note]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{n}</dd>
              {note && <span className={st.change}>{note}</span>}
            </div>
          ))}
        </dl>
      )}
    </section>
  )
}
