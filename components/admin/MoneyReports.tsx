'use client'

import { useState } from 'react'
import { toast } from 'react-toastify'
import { usePeriodReport, useReconciliation } from '@/api/hooks/useAdmin'
import { adminService } from '@/api/services/adminService'
import a from '@/components/account/account.module.css'
import { Field, SelectField } from '@/components/account/Field'
import Bars from '@/components/studio/Bars'
import { cents, day, plural, usd, whole } from '@/components/studio/data'
import { Button } from '@/components/ui/Button'
import { getApiErrorMessage } from '@/lib/api'
import { saveFile } from './data'
import { Load, Pairs, Table, Top } from './parts'
import s from './admin.module.css'

/** Local calendar date, as date boxes want it. */
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const month = (key: string, long = false) => new Date(`${key.slice(0, 7)}-15T12:00`).toLocaleDateString('en-US', { month: long ? 'long' : 'short', ...(long && { year: 'numeric' }) })
export const dayLong = (key: string) => new Date(`${key}T12:00`).toLocaleDateString('en-US', { weekday: 'short', month: 'long', day: 'numeric' })

export default function MoneyReports() {
  const [today] = useState(() => iso(new Date()))
  const [startDate, setStart] = useState(() => iso(new Date(Date.now() - 29 * 864e5)))
  const [endDate, setEnd] = useState(today)
  const [groupBy, setGroupBy] = useState('day')
  const [busy, setBusy] = useState(false)
  const wrong = !startDate || !endDate ? 'Choose both dates' : startDate > endDate ? 'The first day has to come before the last' : ''
  const params = { startDate, endDate, groupBy }
  const report = usePeriodReport(params, !wrong)
  const check = useReconciliation({ startDate, endDate }, !wrong)
  const byDay = groupBy === 'day'
  const name = (key: string) => (byDay ? dayLong(key) : month(key, true))

  const download = async () => {
    setBusy(true)
    try {
      saveFile(`money-${startDate}-to-${endDate}.csv`, await adminService.downloadReportCsv(params))
    } catch (e) {
      toast.error(getApiErrorMessage(e, 'The spreadsheet didn’t download. Try again.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Top title="Money reports" />
      <div className={s.filters}>
        <Field label="From" type="date" max={today} value={startDate} error={wrong} onChange={(e) => setStart(e.target.value)} />
        <Field label="To" type="date" max={today} value={endDate} onChange={(e) => setEnd(e.target.value)} />
        <SelectField label="Add it up by" value={groupBy} onChange={setGroupBy} options={[['day', 'Day'], ['month', 'Month']]} />
        <Button size="lg" variant="secondary" isLoading={busy} disabled={!!wrong} onClick={download}>
          Download spreadsheet
        </Button>
      </div>
      {!wrong && (
        <div className={s.stack} style={{ marginTop: 56 }}>
          <Load from={report} what="this report">
            {(d) => (
              <section>
                <h2>What came in</h2>
                <dl className={a.facts}>
                  <div>
                    <dt>Given</dt>
                    <dd>{usd(d.totals.gross_dollars)}</dd>
                    <span className={a.soft}>{plural(d.totals.count, 'donation')}</span>
                  </div>
                  <div>
                    <dt>Our fees</dt>
                    <dd>{usd(d.totals.platform_fees_dollars)}</dd>
                  </div>
                  <div>
                    <dt>Went to campaigns</dt>
                    <dd>{usd(d.totals.net_dollars)}</dd>
                  </div>
                </dl>
                <div style={{ marginTop: 44 }}>
                  <Bars name="Money given" unit={byDay ? 'day' : 'month'} format={(n) => usd(n)} empty="Nothing came in between these dates." bars={d.periods.map((p) => ({ label: byDay ? day(`${p.period}T12:00`) : month(p.period), full: name(p.period), value: p.gross_dollars }))} />
                </div>
                {d.periods.length > 0 && (
                  <details className={s.more}>
                    <summary>See every {byDay ? 'day' : 'month'}</summary>
                    <Table
                      label="Money by period"
                      rows={d.periods}
                      id={(p) => p.period}
                      cols={[
                        { head: byDay ? 'Day' : 'Month', cell: (p) => name(p.period) },
                        { head: 'Donations', num: true, cell: (p) => whole(p.transaction_count) },
                        { head: 'Given', num: true, cell: (p) => usd(p.gross_dollars) },
                        { head: 'Our fees', num: true, cell: (p) => usd(p.platform_fees_dollars) },
                        { head: 'To campaigns', num: true, cell: (p) => usd(p.net_dollars) },
                      ]}
                    />
                  </details>
                )}
              </section>
            )}
          </Load>
          <Load from={check} what="the fee check">
            {(d) => (
              <section>
                <h2>{d.balanced ? 'Our fees add up' : 'Our fees don’t add up'}</h2>
                <p>{d.balanced ? 'The fees on donations match the fees in our records.' : `There’s a difference of ${cents(Math.abs(d.difference_cents))} between the fees on donations and the fees in our records.`}</p>
                <Pairs
                  rows={[
                    ['Fees on donations', `${cents(d.transaction_fees_cents)} from ${whole(d.transaction_count)}`],
                    ['Fees in our records', `${cents(d.ledger_fees_cents)} from ${whole(d.ledger_count)}`],
                    ['Donations with no fee record', whole(d.discrepancies.transactions_missing_ledger)],
                    ['Fee records with no donation', whole(d.discrepancies.ledger_orphans)],
                  ]}
                />
              </section>
            )}
          </Load>
        </div>
      )}
    </>
  )
}
