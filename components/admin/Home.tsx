'use client'

import { useRef, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { BadgeCheck, Banknote, Flag, ShieldAlert, ShieldCheck, UserX, type LucideIcon } from 'lucide-react'
import { useAdminDashboard } from '@/api/hooks/useAdmin'
import a from '@/components/account/account.module.css'
import { SelectField } from '@/components/account/Field'
import { useScrollProgress } from '@/components/landing/useScrollProgress'
import { Lengths } from '@/components/studio/Bars'
import { plural, usd, when, whole } from '@/components/studio/data'
import type { DashboardOverview } from '@/api/services/adminService'
import { stateOf, words } from './data'
import { Load, None, Table, Top } from './parts'
import s from './admin.module.css'

/** What the team has to deal with, and how the site is doing. */
export default function Home() {
  const [days, setDays] = useState(30)
  const found = useAdminDashboard(days)
  return (
    <>
      <Top title="What needs you" />
      <Load from={found} what="this overview">
        {(d) => (
          <div className={s.stack}>
            <Trays d={d} />
            <section>
              <div className={s.head}>
                <h2>How we’re doing</h2>
                <SelectField label="Show" value={String(days)} onChange={(v) => setDays(+v)} options={[['7', 'The last 7 days'], ['30', 'The last 30 days'], ['90', 'The last 90 days']]} />
              </div>
              <dl className={a.facts}>
                <div>
                  <dt>Given in this time</dt>
                  <dd>{usd(d.finance.window.gross_dollars)}</dd>
                  <span className={a.soft}>{usd(d.finance.all_time.gross_dollars)} since we started</span>
                </div>
                <div>
                  <dt>Our fees</dt>
                  <dd>{usd(d.finance.window.platform_fees_dollars)}</dd>
                  <span className={a.soft}>{usd(d.finance.all_time.platform_fees_dollars)} since we started</span>
                </div>
                <div>
                  <dt>New members</dt>
                  <dd>{whole(d.users.new_in_window)}</dd>
                  <span className={a.soft}>{whole(d.users.total)} in all</span>
                </div>
                <div>
                  <dt>New campaigns</dt>
                  <dd>{whole(d.campaigns.new_in_window)}</dd>
                  <span className={a.soft}>{whole(d.campaigns.total)} in all</span>
                </div>
              </dl>
            </section>
            <div className={s.two}>
              <section>
                <h2>Campaigns</h2>
                <Lengths format={whole} rows={Object.entries(d.campaigns.by_status).map(([k, value]) => ({ name: stateOf(k)[0], value })).sort((x, y) => y.value - x.value)} />
              </section>
              <section>
                <h2>Members</h2>
                <Lengths
                  format={whole}
                  rows={[
                    { name: 'Used the site in the last 30 days', value: d.users.active_30d },
                    { name: 'Can start campaigns', value: d.users.creators },
                    { name: 'Staff', value: d.users.admins },
                    { name: 'Blocked', value: d.users.blocked },
                  ]}
                />
              </section>
            </div>
            <section>
              <h2>What staff did lately</h2>
              {d.recent_activity.length ? (
                <Table
                  label="Recent staff actions"
                  rows={d.recent_activity}
                  id={(x) => x._id}
                  cols={[
                    { head: 'What', cell: (x) => x.description || words(x.action_type) },
                    { head: 'Who', cell: (x) => x.admin_id?.display_name ?? 'Unknown' },
                    { head: 'When', cell: (x) => when(x.created_at) },
                  ]}
                />
              ) : (
                <None>Nothing yet.</None>
              )}
            </section>
          </div>
        )}
      </Load>
    </>
  )
}

/** Each tray's pile grows with what's in it, up to nine sheets. */
function Trays({ d }: { d: DashboardOverview }) {
  const box = useRef<HTMLUListElement>(null)
  useScrollProgress(box, (p) => box.current?.style.setProperty('--p', p.toFixed(3)), { start: (h) => h * 0.75, end: () => 0, calm: 0.5 })
  const trays: [number, string, string, string, LucideIcon][] = [
    [d.campaigns.pending_moderation, 'campaign to look at', 'campaigns to look at', '/admin/moderation', ShieldCheck],
    [d.campaigns.flagged, 'flagged campaign', 'flagged campaigns', '/admin/moderation?status=flagged', Flag],
    [d.queues.open_reports, 'report about a member', 'reports about members', '/admin/users?tab=reports', UserX],
    [d.queues.pending_verifications, 'ID to check', 'IDs to check', '/admin/verifications', BadgeCheck],
    [d.queues.critical_alerts, 'critical risk alert', 'critical risk alerts', '/admin/fraud?severity=critical', ShieldAlert],
    [d.queues.transactions_on_hold, 'payment on hold', 'payments on hold', '/admin/finance?status=pending_hold', Banknote],
  ]
  return (
    <ul className={s.trays} ref={box}>
      {trays.map(([n, one, many, href, Icon]) => {
        const sheets = n ? Math.min(9, 1 + Math.ceil(Math.log2(n + 1))) : 0
        return (
          <li key={href}>
            <Link href={href} data-clear={n ? undefined : ''} aria-label={plural(n, one, many)}>
              <span className={s.pile} aria-hidden="true">
                <span>
                  <i style={{ '--k': 0, '--t': 0 } as CSSProperties}>{!n && <Icon />}</i>
                  {Array.from({ length: sheets }, (_, k) => (
                    <i key={k} style={{ '--k': k + 1, '--t': ((k * 37) % 9) - 4 } as CSSProperties}>
                      {k === sheets - 1 && <Icon />}
                    </i>
                  ))}
                </span>
              </span>
              <strong>{whole(n)}</strong>
              <span>{n === 1 ? one : many}</span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
