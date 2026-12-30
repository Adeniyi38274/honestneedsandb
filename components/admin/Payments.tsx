'use client'

import { useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useAdminRefresh, useAdminTransactions, useFinanceOverview } from '@/api/hooks/useAdmin'
import { adminService, type StatusBucket } from '@/api/services/adminService'
import a from '@/components/account/account.module.css'
import { SelectField } from '@/components/account/Field'
import { byWay, cents, plural, usd, when } from '@/components/studio/data'
import { Button } from '@/components/ui/Button'
import { stateOf } from './data'
import { useMay } from './nav'
import { Ask, Load, None, Pager, Pairs, State, Top, type Question } from './parts'
import s from './admin.module.css'

/** The only ones that can still be marked as refunded. */
const OPEN = ['pending', 'verified']

export default function Payments() {
  const overview = useFinanceOverview()
  return (
    <>
      <Top title="Payments" />
      <div className={s.stack}>
        <Load from={overview} what="the money totals">
          {(d) => (
            <>
              <section>
                <h2>Since we started</h2>
                <dl className={a.facts}>
                  <div>
                    <dt>Given</dt>
                    <dd>{usd(d.volume.gross_dollars)}</dd>
                    <span className={a.soft}>{plural(d.volume.transaction_count, 'donation')}</span>
                  </div>
                  <div>
                    <dt>Went to campaigns</dt>
                    <dd>{usd(d.volume.net_to_creators_dollars)}</dd>
                    <span className={a.soft}>{usd(d.volume.platform_fees_dollars)} in our fees</span>
                  </div>
                  <div>
                    <dt>On hold</dt>
                    <dd>{usd(d.on_hold.amount_dollars)}</dd>
                    <span className={a.soft}>{plural(d.on_hold.count, 'payment')}</span>
                  </div>
                  <div>
                    <dt>Refunded</dt>
                    <dd>{usd(d.refunds.amount_dollars)}</dd>
                    <span className={a.soft}>{plural(d.refunds.count, 'payment')}</span>
                  </div>
                </dl>
              </section>
              <div className={s.two}>
                <Buckets title="Payments to sharers" of={d.payouts_by_status} />
                <Buckets title="Our fees" of={d.fees_by_status} />
              </div>
            </>
          )}
        </Load>
        <List />
      </div>
    </>
  )
}

function Buckets({ title, of }: { title: string; of?: Record<string, StatusBucket> }) {
  const rows = Object.entries(of ?? {})
  return (
    <section>
      <h2>{title}</h2>
      {rows.length ? <Pairs rows={rows.map(([k, b]) => [`${stateOf(k)[0]} (${b.count})`, usd(b.amount_dollars)])} /> : <None>None yet.</None>}
    </section>
  )
}

function List() {
  const [status, setStatus] = useState(useSearchParams().get('status') ?? '')
  const [page, setPage] = useState(1)
  const [q, setQ] = useState<Question | null>(null)
  const refresh = useAdminRefresh()
  const act = useMay()('finance:act')
  const found = useAdminTransactions({ status, page, limit: 25 })
  return (
    <section>
      <h2>Every donation</h2>
      <div className={s.filters} data-few="">
        <SelectField label="Show" value={status} onChange={(v) => (setStatus(v), setPage(1))} options={[['', 'All'], ...['pending', 'pending_hold', 'verified', 'rejected', 'refunded', 'failed'].map((k): [string, string] => [k, stateOf(k)[0]])]} />
      </div>
      <Load from={found} what="donations">
        {({ transactions, pagination }) =>
          transactions.length ? (
            <>
              <ul className={s.list} data-stale={found.isPlaceholderData || undefined}>
                {transactions.map((t) => (
                  <li key={t._id} className={s.item}>
                    <div>
                      <h3>
                        {cents(t.amount_cents)} to {t.campaign_id?.title ?? 'a campaign that’s gone'}
                      </h3>
                      <p className={s.meta}>
                        <span>From {t.supporter_id?.display_name ?? 'a guest'}</span>
                        {byWay(t.payment_method) && <span>Paid{byWay(t.payment_method)}</span>}
                        <span>{when(t.created_at)}</span>
                        <span>Fee {cents(t.platform_fee_cents)}</span>
                        <span>{t.transaction_id}</span>
                      </p>
                    </div>
                    <State of={t.status} />
                    {act && OPEN.includes(t.status) && (
                      <div className={s.acts}>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() =>
                            setQ({
                              title: `Mark ${cents(t.amount_cents)} as refunded?`,
                              text: `This takes it off the total for “${t.campaign_id?.title ?? 'this campaign'}” and asks the owner to send it back to ${t.supporter_id?.display_name ?? 'the guest who gave it'}. It doesn’t move any money: donations go straight to the owner, so only they can return one.`,
                              label: 'Why?',
                              least: 5,
                              action: 'Mark as refunded',
                              danger: true,
                              done: 'Marked as refunded',
                              run: (w) => adminService.refundTransaction(t._id, w).then(refresh),
                            })
                          }
                        >
                          Mark as refunded
                        </Button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
              <Pager of={pagination} onPage={setPage} />
            </>
          ) : (
            <None>No donations here.</None>
          )
        }
      </Load>
      <Ask q={q} onClose={() => setQ(null)} />
    </section>
  )
}
