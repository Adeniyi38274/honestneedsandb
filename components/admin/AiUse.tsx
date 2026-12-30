'use client'

import { useState } from 'react'
import { useAIFeatures, useAILogs, useAIOverview, useAITimeseries } from '@/api/hooks/useAdmin'
import a from '@/components/account/account.module.css'
import { SelectField } from '@/components/account/Field'
import Bars from '@/components/studio/Bars'
import { day, plural, whole } from '@/components/studio/data'
import { timeOf, words } from './data'
import { dayLong } from './MoneyReports'
import { Load, None, Pager, Pairs, State, Table, Top } from './parts'
import s from './admin.module.css'

const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} sec`

export default function AiUse() {
  const [days, setDays] = useState(30)
  const overview = useAIOverview(days)
  const series = useAITimeseries(days)
  return (
    <>
      <Top title="AI use">Where the site uses AI, how often, and whether it works.</Top>
      <div className={s.filters} data-few="">
        <SelectField label="Show" value={String(days)} onChange={(v) => setDays(+v)} options={[['7', 'The last 7 days'], ['30', 'The last 30 days'], ['90', 'The last 90 days']]} />
      </div>
      <div className={s.stack} style={{ marginTop: 44 }}>
        <Load from={overview} what="AI use">
          {(d) => (
            <>
              {!d.provider.enabled && <p className={s.note}>AI is off, so its features won’t work.</p>}
              <dl className={a.facts} style={{ marginTop: 0 }}>
                <div>
                  <dt>Times used</dt>
                  <dd>{whole(d.summary.totalCalls)}</dd>
                </div>
                <div>
                  <dt>Worked</dt>
                  <dd>{d.summary.totalCalls ? `${Math.round(d.summary.successRate * 100)}%` : 'None yet'}</dd>
                  <span className={a.soft}>{plural(d.summary.failedCalls, 'failure')}</span>
                </div>
                <div>
                  <dt>Usual wait</dt>
                  <dd>{seconds(d.summary.avgLatencyMs)}</dd>
                </div>
                <div>
                  <dt>Tokens</dt>
                  <dd>{whole(d.summary.totalTokens)}</dd>
                  <span className={a.soft}>What AI use is billed by</span>
                </div>
              </dl>
              <section>
                <h2>Use each day</h2>
                <Load from={series} what="daily use">
                  {(points) => <Bars name="Times AI was used" format={whole} empty="Nobody has used AI in this time." bars={points.map((p) => ({ label: day(`${p.date.slice(0, 10)}T12:00`), full: dayLong(p.date.slice(0, 10)), value: p.calls }))} />}
                </Load>
              </section>
              <section>
                <h2>What it’s used for</h2>
                {d.byFeature.length ? (
                  <Table
                    label="AI use by feature"
                    rows={d.byFeature}
                    id={(f) => f.feature}
                    cols={[
                      { head: 'Feature', cell: (f) => words(f.feature) },
                      { head: 'Used', num: true, cell: (f) => whole(f.calls) },
                      { head: 'Worked', num: true, cell: (f) => `${Math.round(f.successRate * 100)}%` },
                      { head: 'Tokens', num: true, cell: (f) => whole(f.totalTokens) },
                      { head: 'Usual wait', num: true, cell: (f) => seconds(f.avgLatencyMs) },
                    ]}
                  />
                ) : (
                  <None>Nothing yet.</None>
                )}
              </section>
              <Logs />
              <section>
                <h2>How it’s set up</h2>
                <Pairs
                  rows={[
                    ['Company', words(d.provider.name)],
                    ['Main model', d.provider.model],
                    ['Fast model', d.provider.fastModel],
                    ['Most requests each person can make', `${whole(d.config.rateLimit.maxRequests)} every ${plural(Math.max(1, Math.round(d.config.rateLimit.windowMs / 60000)), 'minute')}`],
                    ['Risk score that alerts staff', d.config.fraudReviewThreshold],
                    ['Score that blocks a comment', d.config.moderationBlockThreshold],
                    ['Score that warns about a comment', d.config.moderationWarnThreshold],
                  ]}
                />
              </section>
            </>
          )}
        </Load>
      </div>
    </>
  )
}

function Logs() {
  const [feature, setFeature] = useState('')
  const [success, setSuccess] = useState('')
  const [page, setPage] = useState(1)
  const features = useAIFeatures()
  const found = useAILogs({ feature, success, page, limit: 20 })
  return (
    <section>
      <h2>Every use</h2>
      <div className={s.filters} data-few="">
        <SelectField label="Feature" value={feature} onChange={(v) => (setFeature(v), setPage(1))} options={[['', 'Any'], ...(features.data ?? []).map((f): [string, string] => [f, words(f)])]} />
        <SelectField label="Result" value={success} onChange={(v) => (setSuccess(v), setPage(1))} options={[['', 'Any'], ['true', 'Worked'], ['false', 'Failed']]} />
      </div>
      <Load from={found} what="the list">
        {({ logs, pagination }) =>
          logs.length ? (
            <>
              <Table
                label="AI uses"
                rows={logs}
                id={(x) => x._id}
                cols={[
                  { head: 'Feature', cell: (x) => words(x.feature) },
                  { head: 'Who', cell: (x) => x.user_id?.display_name ?? 'Automatic' },
                  { head: 'When', cell: (x) => timeOf(x.created_at) },
                  { head: 'Tokens', num: true, cell: (x) => whole(x.input_tokens + x.output_tokens) },
                  { head: 'Wait', num: true, cell: (x) => seconds(x.latency_ms) },
                  { head: 'Result', cell: (x) => (x.success ? <State as={['Worked', 'good']} /> : <><State as={['Failed', 'bad']} /> {x.error}</>) },
                ]}
              />
              <Pager of={pagination} onPage={setPage} />
            </>
          ) : (
            <None>Nothing here.</None>
          )
        }
      </Load>
    </section>
  )
}
