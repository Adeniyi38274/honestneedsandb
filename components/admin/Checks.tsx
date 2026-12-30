'use client'

import { useRef, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { ArrowLeft, FileText } from 'lucide-react'
import { useAdminRefresh, useVerificationDetail, useVerifications } from '@/api/hooks/useAdmin'
import { adminService } from '@/api/services/adminService'
import a from '@/components/account/account.module.css'
import { SelectField } from '@/components/account/Field'
import { useScrollProgress } from '@/components/landing/useScrollProgress'
import { when } from '@/components/studio/data'
import { Button } from '@/components/ui/Button'
import { dateOf, stateOf, words } from './data'
import { useMay } from './nav'
import { Ask, Load, None, Pager, Pairs, State, Top, type Question } from './parts'
import s from './admin.module.css'

/** Photos and papers someone sent in, standing up off the desk as they scroll into view. */
export function Papers({ of }: { of: { name: string; url?: string | null; pdf?: boolean }[] }) {
  const box = useRef<HTMLDivElement>(null)
  useScrollProgress(box, (p) => box.current?.style.setProperty('--p', Math.min(1, p * 2).toFixed(3)), { start: (h) => h * 0.95, end: () => 0, calm: 1 })
  const papers = of.filter((d): d is { name: string; url: string; pdf?: boolean } => /^https?:|^\//.test(d.url ?? ''))
  if (!papers.length) return <None>No documents were sent.</None>
  return (
    <div className={s.papers} ref={box}>
      {papers.map((d, i) => (
        <a key={d.url + i} href={d.url} target="_blank" rel="noopener noreferrer" style={{ '--t': i % 2 ? 1.5 : -1.5 } as CSSProperties}>
          <span>
            {d.pdf || /\.pdf(\?|$)/i.test(d.url) ? (
              <FileText size={56} aria-hidden />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={d.url} alt="" />
            )}
          </span>
          <span>
            {d.name}
            <span className="sr-only"> (opens in a new tab)</span>
          </span>
        </a>
      ))}
    </div>
  )
}

const WAITING = ['pending', 'needs_more_info']

export function Checks() {
  const [status, setStatus] = useState('pending')
  const [page, setPage] = useState(1)
  const found = useVerifications({ status, page, limit: 20 })
  return (
    <>
      <Top title="ID checks">Look at each person’s ID and photo, and decide whether they are who they say.</Top>
      <div className={s.filters} data-few="">
        <SelectField label="Show" value={status} onChange={(v) => (setStatus(v), setPage(1))} options={[...['pending', 'needs_more_info', 'approved', 'rejected'].map((k): [string, string] => [k, stateOf(k)[0]]), ['all', 'All']]} />
      </div>
      <Load from={found} what="ID checks">
        {({ submissions, pagination }) =>
          submissions.length ? (
            <>
              <ul className={s.list} data-stale={found.isPlaceholderData || undefined}>
                {submissions.map((v) => (
                  <li key={v._id} className={`${s.item} ${s.go}`}>
                    <div>
                      <h3>
                        <Link href={`/admin/verifications/${v._id}`}>{v.user_id?.display_name ?? 'Someone who has left'}</Link>
                      </h3>
                      <p className={s.meta}>
                        <span>{words(v.document_type)}</span>
                        <span>{words(v.tier)}</span>
                        <span>Sent {when(v.submitted_at)}</span>
                      </p>
                    </div>
                    <State of={v.status} />
                  </li>
                ))}
              </ul>
              <Pager of={pagination} onPage={setPage} />
            </>
          ) : (
            <None>{status === 'pending' ? 'Nobody is waiting for an ID check.' : 'No ID checks here.'}</None>
          )
        }
      </Load>
    </>
  )
}

export function Check({ id }: { id: string }) {
  const found = useVerificationDetail(id)
  const refresh = useAdminRefresh()
  const act = useMay()('verification:act')
  const [q, setQ] = useState<Question | null>(null)
  return (
    <>
      <Link href="/admin/verifications" className={a.link} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginBottom: 22 }}>
        <ArrowLeft size={20} aria-hidden /> ID checks
      </Link>
      <Load from={found} what="this ID check">
        {(v) => {
          const name = v.user_id?.display_name ?? 'Someone who has left'
          return (
            <>
              <h1 style={{ overflowWrap: 'anywhere', marginBottom: 18 }}>{name}</h1>
              <State of={v.status} />
              <div className={s.desk} style={{ marginTop: 34 }}>
                <Papers of={[{ name: 'Front of their ID', url: v.document_front_url }, { name: 'Back of their ID', url: v.document_back_url }, { name: 'Their photo', url: v.selfie_url }]} />
                <section>
                  <h2>Does everything match?</h2>
                  <Pairs
                    rows={[
                      ['Email', v.user_id?.email],
                      ['Document', words(v.document_type)],
                      ['Kind of check', words(v.tier)],
                      ['Trust score', v.user_id?.trust_score],
                      ['Sent', dateOf(v.submitted_at)],
                      ['Decided', dateOf(v.reviewed_at)],
                      ...Object.entries(v.automated_checks ?? {})
                        .filter(([, x]) => typeof x !== 'object')
                        .map(([k, x]): [string, string] => [words(k), typeof x === 'boolean' ? (x ? 'Yes' : 'No') : String(x)]),
                      ['Why it was turned down', v.rejection_reason],
                      ['Notes', v.review_notes],
                    ]}
                  />
                  {act && WAITING.includes(v.status) && (
                    <div className={s.acts} style={{ marginTop: 28 }}>
                      <Button size="lg" onClick={() => setQ({ title: `Approve ${name}?`, text: 'Their profile will show that we’ve checked their ID.', action: 'Approve', done: 'Approved', run: () => adminService.approveVerification(id, {}).then(refresh) })}>
                        Approve
                      </Button>
                      <Button
                        size="lg"
                        variant="secondary"
                        onClick={() => setQ({ title: 'Ask for more', label: 'What do you need?', start: 'Please send clearer photos of your ID.', least: 5, action: 'Ask them', done: 'We’ve asked them', run: (w) => adminService.requestVerificationInfo(id, w).then(refresh) })}
                      >
                        Ask for more
                      </Button>
                      <Button size="lg" variant="danger" onClick={() => setQ({ title: `Turn ${name} down?`, label: 'Why? They’ll see this.', least: 5, action: 'Turn down', danger: true, done: 'Turned down', run: (w) => adminService.rejectVerificationSubmission(id, w).then(refresh) })}>
                        Turn down
                      </Button>
                    </div>
                  )}
                </section>
              </div>
            </>
          )
        }}
      </Load>
      <Ask q={q} onClose={() => setQ(null)} />
    </>
  )
}
