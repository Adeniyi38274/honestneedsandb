'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useAdminDo, useAdminRefresh, useFraudAlerts, useFraudDashboard } from '@/api/hooks/useAdmin'
import { adminService, type FraudAssessment } from '@/api/services/adminService'
import a from '@/components/account/account.module.css'
import { SelectField } from '@/components/account/Field'
import { when, whole } from '@/components/studio/data'
import { Button } from '@/components/ui/Button'
import { SEVERITY, stateOf, words } from './data'
import { useMay } from './nav'
import { Ask, Load, None, Pager, State, Top, type Question } from './parts'
import s from './admin.module.css'

const SUBJECT: Record<string, string> = { campaign: '/campaigns/', user: '/admin/users/' }

export default function Risk() {
  const summary = useFraudDashboard()
  const [status, setStatus] = useState('open')
  const [severity, setSeverity] = useState(useSearchParams().get('severity') ?? '')
  const [page, setPage] = useState(1)
  const [q, setQ] = useState<Question | null>(null)
  const alerts = useFraudAlerts({ status, severity, page, limit: 20 })
  const refresh = useAdminRefresh()
  const act = useMay()('fraud:act')
  const run = useAdminDo()
  const review = (r: FraudAssessment, decision: string) => (notes: string) => adminService.reviewAssessment(r._id, { decision, notes: notes || undefined }).then(refresh)

  return (
    <>
      <Top title="Risk alerts">Things that look wrong, found by our automatic checks. They can be mistaken, so look before you act.</Top>
      <div className={s.stack}>
        <section>
          <Load from={summary} what="the summary">
            {(d) => (
              <dl className={a.facts} style={{ marginTop: 0 }}>
                {(['critical', 'high', 'medium', 'low'] as const).map((k) => (
                  <div key={k}>
                    <dt>{SEVERITY[k][0]}</dt>
                    <dd>{whole(d.alerts.by_severity[k] ?? 0)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </Load>
        </section>
        <section>
          <h2>Alerts</h2>
          <div className={s.filters} data-few="">
            <SelectField label="Show" value={status} onChange={(v) => (setStatus(v), setPage(1))} options={[...['open', 'investigating', 'escalated', 'resolved', 'dismissed'].map((k): [string, string] => [k, stateOf(k)[0]]), ['', 'All alerts']]} />
            <SelectField label="How serious" value={severity} onChange={(v) => (setSeverity(v), setPage(1))} options={[['', 'Any'], ...Object.entries(SEVERITY).map(([k, [name]]): [string, string] => [k, name])]} />
          </div>
          <Load from={alerts} what="alerts">
            {({ alerts: list, pagination }) =>
              list.length ? (
                <>
                  <ul className={s.list} data-stale={alerts.isPlaceholderData || undefined}>
                    {list.map((x) => (
                      <li key={x._id} className={s.item}>
                        <div>
                          <h3>{x.title}</h3>
                          <p className={s.meta}>
                            <span>{words(x.alert_type)}</span>
                            <span>{stateOf(x.status)[0]}</span>
                            <span>{when(x.created_at)}</span>
                            {x.assigned_to && <span>{x.assigned_to.display_name} is on it</span>}
                          </p>
                          {x.description && <p className={s.words}>{x.description}</p>}
                        </div>
                        <State as={SEVERITY[x.severity] ?? [words(x.severity), '']} />
                        {act && !['resolved', 'dismissed'].includes(x.status) && (
                          <div className={s.acts}>
                            {!x.assigned_to && (
                              <Button size="sm" onClick={() => run(() => adminService.actOnAlert(x._id, { action: 'assign' }), 'It’s yours')}>
                                I’ll look into it
                              </Button>
                            )}
                            <Button size="sm" variant="secondary" onClick={() => setQ({ title: 'Mark as sorted', label: 'What did you do?', least: 5, action: 'Mark as sorted', done: 'Alert sorted', run: (w) => adminService.actOnAlert(x._id, { action: 'resolve', notes: w }).then(refresh) })}>
                              Sorted
                            </Button>
                            <Button size="sm" variant="secondary" onClick={() => setQ({ title: 'Dismiss this alert?', label: 'Why is it a false alarm?', least: 5, action: 'Dismiss it', done: 'Alert dismissed', run: (w) => adminService.actOnAlert(x._id, { action: 'dismiss', notes: w }).then(refresh) })}>
                              False alarm
                            </Button>
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                  <Pager of={pagination} onPage={setPage} />
                </>
              ) : (
                <None>{status === 'open' ? 'No open alerts.' : 'No alerts here.'}</None>
              )
            }
          </Load>
        </section>
        {!!summary.data?.ai_assessments.top_risks.length && (
          <section>
            <h2>What our AI thinks is riskiest</h2>
            <ul className={s.list}>
              {summary.data.ai_assessments.top_risks.map((r) => {
                const to = SUBJECT[r.subject_type?.toLowerCase()]
                return (
                  <li key={r._id} className={s.item}>
                    <div>
                      <h3>{r.summary || `A ${words(r.subject_type).toLowerCase()} scored ${r.risk_score}`}</h3>
                      <p className={s.meta}>
                        <span>Risk score {r.risk_score}</span>
                        {r.recommended_action && <span>Suggests: {words(r.recommended_action).toLowerCase()}</span>}
                        {to && <Link href={to + r.subject_id}>See the {r.subject_type.toLowerCase() === 'user' ? 'member' : 'campaign'}</Link>}
                      </p>
                    </div>
                    <State as={SEVERITY[r.risk_level] ?? [words(r.risk_level), '']} />
                    {act && (<div className={s.acts}>
                      <Button size="sm" variant="secondary" onClick={() => setQ({ title: 'Nothing wrong here?', label: 'Note', action: 'Clear it', done: 'Cleared', run: review(r, 'clear') })}>
                        It’s fine
                      </Button>
                      <Button size="sm" variant="danger" onClick={() => setQ({ title: 'Is this really fraud?', text: 'It will be recorded as fraud, and action may be taken against the account.', label: 'What did you find?', least: 5, action: 'Yes, it’s fraud', danger: true, done: 'Recorded as fraud', run: review(r, 'confirm') })}>
                        It’s fraud
                      </Button>
                    </div>)}
                  </li>
                )
              })}
            </ul>
          </section>
        )}
      </div>
      <Ask q={q} onClose={() => setQ(null)} />
    </>
  )
}
