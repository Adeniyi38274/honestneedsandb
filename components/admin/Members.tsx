'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useAdminRefresh, useAdminReports, useAdminUsers } from '@/api/hooks/useAdmin'
import { adminService, type AdminUser, type UserReport } from '@/api/services/adminService'
import { Field, SelectField } from '@/components/account/Field'
import { when } from '@/components/studio/data'
import { Button } from '@/components/ui/Button'
import { dateOf, SEVERITY, words, type Tone } from './data'
import { useMay } from './nav'
import { Ask, Load, None, Pager, State, Top, type Question } from './parts'
import s from './admin.module.css'

export const ROLE: Record<string, string> = { user: 'Supporter', creator: 'Can start campaigns', admin: 'Staff' }
export const standing = (u: AdminUser): [string, Tone] =>
  (u as { deleted_at?: string }).deleted_at || (u as { is_deleted?: boolean }).is_deleted ? ['Deleted', ''] : u.blocked ? ['Blocked', 'bad'] : ['Active', 'good']

export default function Members() {
  const reports = useSearchParams().get('tab') === 'reports'
  return (
    <>
      <Top title="Members" />
      <nav className={s.tabs} aria-label="Members">
        <Link href="/admin/users" aria-current={reports ? undefined : 'page'}>
          Everyone
        </Link>
        <Link href="/admin/users?tab=reports" aria-current={reports ? 'page' : undefined}>
          Reports
        </Link>
      </nav>
      {reports ? <Reports /> : <Everyone />}
    </>
  )
}

function Everyone() {
  const [typed, setTyped] = useState('')
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const found = useAdminUsers({ search, role, status, page, limit: 20 })
  const look = (e: FormEvent) => {
    e.preventDefault()
    setSearch(typed.trim())
    setPage(1)
  }
  return (
    <>
      <form className={s.filters} onSubmit={look}>
        <Field label="Find someone" type="search" placeholder="Name or email" value={typed} onChange={(e) => (setTyped(e.target.value), e.target.value || (setSearch(''), setPage(1)))} />
        <SelectField label="Role" value={role} onChange={(v) => (setRole(v), setPage(1))} options={[['', 'Any role'], ...Object.entries(ROLE)]} />
        <SelectField label="Status" value={status} onChange={(v) => (setStatus(v), setPage(1))} options={[['', 'Any status'], ['active', 'Active'], ['blocked', 'Blocked'], ['deleted', 'Deleted']]} />
        <Button type="submit" size="lg">
          Find
        </Button>
      </form>
      <Load from={found} what="members">
        {({ users, pagination }) =>
          users.length ? (
            <>
              <ul className={s.list} data-stale={found.isPlaceholderData || undefined}>
                {users.map((u) => (
                  <li key={u._id} className={`${s.item} ${s.go}`}>
                    <div>
                      <h3>
                        <Link href={`/admin/users/${u._id}`}>{u.display_name || u.email}</Link>
                      </h3>
                      <p className={s.meta}>
                        <span>{u.email}</span>
                        <span>{ROLE[u.role] ?? words(u.role)}</span>
                        <span>{u.verification_status === 'verified' ? 'ID confirmed' : 'ID not confirmed'}</span>
                        {u.trust_score != null && <span>Trust score {u.trust_score}</span>}
                        <span>Joined {dateOf(u.created_at)}</span>
                      </p>
                    </div>
                    <State as={status === 'deleted' ? ['Deleted', ''] : standing(u)} />
                  </li>
                ))}
              </ul>
              <Pager of={pagination} onPage={setPage} />
            </>
          ) : (
            <None>{search ? `Nobody matches “${search}”.` : 'Nobody here.'}</None>
          )
        }
      </Load>
    </>
  )
}

const KIND: Record<string, string> = { campaign: 'their campaign', post: 'their post', comment: 'their comment', video: 'their video' }

export function ReportItem({ r, ask }: { r: UserReport; ask: (q: Question) => void }) {
  const refresh = useAdminRefresh()
  const may = useMay()
  const act = may('user:manage') || may('campaign_moderation:act')
  const about = r.reported_user_id
  const open = r.status === 'open' || r.status === 'investigating'
  return (
    <li className={s.item}>
      <div>
        <h3>{words(r.reason)}</h3>
        <p className={s.meta}>
          {about && (
            <span>
              About <Link href={`/admin/users/${about._id}`}>{about.display_name}</Link>
              {about.blocked && ' (blocked)'}
            </span>
          )}
          {r.about && (
            <span>
              For {KIND[r.about.kind] ?? 'something they made'}
              {r.about.title && ': '}
              {r.about.title && (r.about.path ? <Link href={r.about.path} target="_blank">{r.about.title}</Link> : r.about.title)}
            </span>
          )}
          <span>From {r.reporter_id?.display_name ?? 'someone who has left'}</span>
          <span>{when(r.created_at)}</span>
          <span>{(SEVERITY[r.severity] ?? [words(r.severity)])[0]}</span>
        </p>
        {r.description && <p className={s.words}>{r.description}</p>}
      </div>
      <State of={r.status} />
      {act && open && (
        <div className={s.acts}>
          <Button size="sm" onClick={() => ask({ title: 'Mark as sorted', label: 'What did you do about it?', least: 5, action: 'Mark as sorted', done: 'Report sorted', run: (w) => adminService.resolveReport(r._id, { resolution: w, actionTaken: 'other' }).then(refresh) })}>
            Sorted
          </Button>
          <Button size="sm" variant="secondary" onClick={() => ask({ title: 'Dismiss this report?', text: 'Nothing will happen to the person it’s about.', label: 'Why?', least: 5, action: 'Dismiss it', done: 'Report dismissed', run: (w) => adminService.dismissReport(r._id, w).then(refresh) })}>
            Dismiss
          </Button>
        </div>
      )}
    </li>
  )
}

function Reports() {
  const [status, setStatus] = useState('open')
  const [page, setPage] = useState(1)
  const [q, setQ] = useState<Question | null>(null)
  const found = useAdminReports({ status, page, limit: 20 })
  return (
    <>
      <div className={s.filters} data-few="">
        <SelectField label="Show" value={status} onChange={(v) => (setStatus(v), setPage(1))} options={[['open', 'Open'], ['investigating', 'Being looked into'], ['resolved', 'Sorted'], ['dismissed', 'Dismissed'], ['', 'All reports']]} />
      </div>
      <Load from={found} what="reports">
        {({ reports, pagination }) =>
          reports.length ? (
            <>
              <ul className={s.list} data-stale={found.isPlaceholderData || undefined}>
                {reports.map((r) => (
                  <ReportItem key={r._id} r={r} ask={setQ} />
                ))}
              </ul>
              <Pager of={pagination} onPage={setPage} />
            </>
          ) : (
            <None>{status === 'open' ? 'No open reports.' : 'No reports here.'}</None>
          )
        }
      </Load>
      <Ask q={q} onClose={() => setQ(null)} />
    </>
  )
}
