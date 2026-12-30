'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useBusinessVerificationQueue, useReviewBusinessVerification } from '@/api/hooks/useBusiness'
import { businessService } from '@/api/services/businessService'
import { SelectField } from '@/components/account/Field'
import { INDUSTRY, PAPERS } from '@/components/business/data'
import { when } from '@/components/studio/data'
import { Button } from '@/components/ui/Button'
import type { AdminBusinessVerification } from '@/types/business'
import { Papers } from './Checks'
import { dateOf, stateOf } from './data'
import { Ask, Load, None, Pager, Pairs, State, Top, type Question } from './parts'
import s from './admin.module.css'

export default function BusinessChecks() {
  const [status, setStatus] = useState('pending')
  const [page, setPage] = useState(1)
  const [q, setQ] = useState<Question | null>(null)
  const found = useBusinessVerificationQueue(page, 20, status)
  const review = useReviewBusinessVerification()

  const shop = (v: AdminBusinessVerification) => (typeof v.business_id === 'object' ? v.business_id : null)
  const owner = (v: AdminBusinessVerification) => (typeof v.user_id === 'object' ? v.user_id : null)

  return (
    <>
      <Top title="Business checks">Make sure each business is real before its page says so.</Top>
      <div className={s.filters} data-few="">
        <SelectField label="Show" value={status} onChange={(v) => (setStatus(v), setPage(1))} options={['pending', 'needs_more_info', 'approved', 'rejected'].map((k) => [k, stateOf(k)[0]])} />
      </div>
      <Load from={found} what="business checks">
        {({ submissions, pagination }) =>
          submissions.length ? (
            <>
              <ul className={s.list}>
                {submissions.map((v) => {
                  const b = shop(v)
                  const o = owner(v)
                  const name = b?.business_name ?? v.legal_business_name
                  const waiting = v.status === 'pending' || v.status === 'needs_more_info'
                  return (
                    <li key={v._id} className={s.item}>
                      <div>
                        <h3>{b ? <Link href={`/business/${b.slug || b._id}`} target="_blank">{name}</Link> : name}</h3>
                        <p className={s.meta}>
                          {b && <span>{INDUSTRY[b.industry] ?? 'Other'}</span>}
                          {o && <span>From {o.display_name || o.username || o.email}</span>}
                          <span>Sent {when(v.submitted_at)}</span>
                        </p>
                      </div>
                      <State of={v.status} />
                      <details className={s.more} style={{ gridColumn: '1 / -1', margin: 0 }} open={waiting && submissions.length === 1}>
                        <summary>See their papers ({v.documents.length})</summary>
                        <div className={s.desk}>
                          <Papers of={v.documents.map((d) => ({ name: PAPERS[d.document_type] ?? 'A document', url: d.url, pdf: d.format === 'pdf' }))} />
                          <Pairs rows={[['Legal name', v.legal_business_name], ['Registration number', v.registration_number], ['Tax number', v.tax_id], ['Email', o?.email], ['Decided', dateOf(v.reviewed_at)], ['Why it was turned down', v.rejection_reason], ['Notes', v.review_notes]]} />
                        </div>
                      </details>
                      <div className={s.acts}>
                        {waiting && (
                          <>
                            <Button size="sm" onClick={() => setQ({ title: `Approve ${name}?`, text: 'Their page will show that we’ve checked them.', action: 'Approve', done: 'Approved', run: () => review.mutateAsync({ submissionId: v._id, decision: 'approve' }) })}>
                              Approve
                            </Button>
                            {v.status === 'pending' && <Button size="sm" variant="secondary" onClick={() => setQ({ title: 'Ask for more', label: 'What do you need?', least: 5, action: 'Ask them', done: 'We’ve asked them', run: (w) => review.mutateAsync({ submissionId: v._id, decision: 'needs_more_info', notes: w }) })}>
                              Ask for more
                            </Button>}
                            <Button size="sm" variant="danger" onClick={() => setQ({ title: `Turn ${name} down?`, label: 'Why? They’ll see this.', least: 5, action: 'Turn down', danger: true, done: 'Turned down', run: (w) => review.mutateAsync({ submissionId: v._id, decision: 'reject', rejection_reason: w }) })}>
                              Turn down
                            </Button>
                          </>
                        )}
                        {b && (b.status === 'suspended' ? (
                          <Button size="sm" variant="secondary" onClick={() => setQ({ title: `Bring ${name} back?`, text: 'Its page shows again, unless its owner had hidden it.', action: 'Bring it back', done: 'Business is back', run: () => businessService.setSuspension(b._id, false).then(() => found.refetch()) })}>
                            Bring back
                          </Button>
                        ) : (
                          <Button size="sm" variant="danger" onClick={() => setQ({ title: `Switch ${name} off?`, text: 'Its page and everything it posted stop showing until you bring it back.', label: 'Why? They’ll see this.', least: 5, action: 'Switch it off', danger: true, done: 'Business switched off', run: (w) => businessService.setSuspension(b._id, true, w).then(() => found.refetch()) })}>
                            Switch off
                          </Button>
                        ))}
                      </div>
                    </li>
                  )
                })}
              </ul>
              <Pager of={pagination} onPage={setPage} />
            </>
          ) : (
            <None>{status === 'pending' ? 'No businesses are waiting.' : 'No businesses here.'}</None>
          )
        }
      </Load>
      <Ask q={q} onClose={() => setQ(null)} />
    </>
  )
}
