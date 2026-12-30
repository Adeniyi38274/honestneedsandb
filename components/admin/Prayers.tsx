'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { useAdminRefresh } from '@/api/hooks/useAdmin'
import a from '@/components/account/account.module.css'
import { SelectField } from '@/components/account/Field'
import { Lengths } from '@/components/studio/Bars'
import { plural, when, whole } from '@/components/studio/data'
import { Button } from '@/components/ui/Button'
import { apiClient, getApiErrorMessage } from '@/lib/api'
import { saveFile, stateOf, words } from './data'
import { Ask, Load, None, Pager, State, Top, type Question } from './parts'
import { useMay } from './nav'
import s from './admin.module.css'

interface Prayer {
  _id: string
  campaign_id?: { _id: string; title: string }
  type: string
  content?: string
  audio_url?: string
  video_url?: string
  status: string
  report_count?: number
  is_anonymous?: boolean
  created_at: string
  supporter_id?: { _id: string; name?: string; display_name?: string }
}
interface Signs {
  stats?: { highRiskCount?: number; flaggedToday?: number; atRiskUsers?: number; blockedToday?: number }
  topSpammers?: { userId: string; name?: string; flagCount: number }[]
  flagReasons?: Record<string, number>
  patterns?: Record<string, number>
}
interface Report {
  total?: { count: number }[]
  byStatus?: { status: string; count: number }[]
  byType?: { type: string; count: number }[]
  compliance?: { approvalRate?: number; flagRate?: number; avgResolutionTime?: number }
  alerts?: { severity: string; message: string }[]
}
const SIZE = 25
const get = <T,>(url: string, params?: URLSearchParams | Record<string, string>) => apiClient.get(`/admin/prayers/${url}`, { params }).then((r) => r.data.data as T)
const send = (what: string, body: { prayerIds: string[]; reason?: string }) => apiClient.post(`/admin/prayers/bulk-${what}`, body)
const TABS = [['check', 'To check'], ['signs', 'Signs of spam'], ['numbers', 'Numbers']] as const
const SHOW: Record<string, string[]> = { waiting: ['submitted', 'flagged'], flagged: ['flagged'], approved: ['approved'], rejected: ['rejected'] }

export default function Prayers() {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('check')
  return (
    <>
      <Top title="Prayers">Prayers people sent to campaigns.</Top>
      <div className={s.tabs} role="group" aria-label="Prayers">
        {TABS.map(([k, name]) => (
          <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)}>
            {name}
          </button>
        ))}
      </div>
      {tab === 'check' ? <ToCheck /> : tab === 'signs' ? <SpamSigns /> : <Numbers />}
    </>
  )
}

function ToCheck() {
  const [show, setShow] = useState('waiting')
  const [sort, setSort] = useState('created_at')
  const [page, setPage] = useState(1)
  const [picked, setPicked] = useState<string[]>([])
  const [q, setQ] = useState<Question | null>(null)
  const refresh = useAdminRefresh()
  const found = useQuery({
    queryKey: ['admin', 'prayers', 'queue', show, sort, page],
    queryFn: () => {
      const params = new URLSearchParams({ sortBy: sort, sortOrder: '-1', limit: String(SIZE), offset: String((page - 1) * SIZE) })
      SHOW[show].forEach((x) => params.append('status', x))
      return get<{ prayers?: Prayer[]; pagination?: { total: number } }>('moderation-queue', params)
    },
  })
  const move = (to: () => void) => (to(), setPicked([]))
  // What was chosen stays chosen if it doesn't go through.
  const act = (what: string) => (reason: string) =>
    send(what, { prayerIds: picked, ...(reason && { reason }) }).then(() => {
      setPicked([])
      refresh()
    })
  const some = plural(picked.length, 'prayer')
  const can = useMay()('content_moderation:act')
  return (
    <>
      <div className={s.filters} data-few="">
        <SelectField label="Show" value={show} onChange={(v) => move(() => (setShow(v), setPage(1)))} options={[['waiting', 'Needs a look'], ['flagged', 'Flagged'], ['approved', 'Approved'], ['rejected', 'Turned down']]} />
        <SelectField label="Order" value={sort} onChange={(v) => move(() => (setSort(v), setPage(1)))} options={[['created_at', 'Newest first'], ['report_count', 'Most reported']]} />
      </div>
      <Load from={found} what="prayers">
        {({ prayers = [], pagination }) => {
          const total = pagination?.total ?? prayers.length
          const all = prayers.length > 0 && prayers.every((p) => picked.includes(p._id))
          return prayers.length ? (
            <>
              {can && (
                <label className={s.tick} style={{ marginTop: 26 }}>
                  <input type="checkbox" checked={all} onChange={() => setPicked(all ? [] : prayers.map((p) => p._id))} /> Choose all on this page
                </label>
              )}
              <ul className={s.list} style={{ marginTop: 16 }}>
                {prayers.map((p) => {
                  const on = picked.includes(p._id)
                  return (
                    <li key={p._id} className={s.item} data-picked={on || undefined}>
                      <div>
                        <label className={s.tick}>
                          <input type="checkbox" hidden={!can} disabled={!can} checked={on} onChange={() => setPicked((x) => (on ? x.filter((i) => i !== p._id) : [...x, p._id]))} />
                          <span className={s.words}>{p.content || (p.type === 'voice' ? 'A voice prayer' : p.type === 'video' ? 'A video prayer' : 'A tap to say “I’m praying”')}</span>
                        </label>
                        {p.audio_url && <audio controls preload="none" src={p.audio_url} style={{ width: '100%', marginTop: 14 }} />}
                        {p.video_url && (
                          <div className={s.video}>
                            <video controls preload="none" src={p.video_url} style={{ width: '100%', display: 'block' }} />
                          </div>
                        )}
                        <p className={s.meta}>
                          <span>
                            {p.supporter_id?.name ?? p.supporter_id?.display_name ?? 'A guest'}
                            {p.is_anonymous && ' (name hidden on the site)'}
                          </span>
                          {p.campaign_id && (
                            <Link href={`/campaigns/${p.campaign_id._id}`} target="_blank">
                              {p.campaign_id.title}
                            </Link>
                          )}
                          <span>{when(p.created_at)}</span>
                          {!!p.report_count && <span>{plural(p.report_count, 'report')}</span>}
                        </p>
                      </div>
                      <State of={p.status} />
                    </li>
                  )
                })}
              </ul>
              {picked.length > 0 && (
                <div className={s.bulk} role="group" aria-label="Chosen prayers">
                  <strong aria-live="polite">{some} chosen</strong>
                  <Button size="sm" variant="gold" onClick={() => setQ({ title: `Approve ${some}?`, text: 'They’ll show on the campaigns they were sent to.', action: 'Approve', done: 'Approved', run: act('approve') })}>
                    Approve
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => setQ({ title: `Flag ${some}`, label: 'What’s wrong?', least: 3, action: 'Flag', done: 'Flagged', run: act('flag') })}>
                    Flag
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => setQ({ title: `Turn down ${some}?`, text: 'They won’t show on the site.', label: 'Why?', least: 3, action: 'Turn down', danger: true, done: 'Turned down', run: act('reject') })}>
                    Turn down
                  </Button>
                </div>
              )}
              <Pager of={{ page, limit: SIZE, total, totalPages: Math.ceil(total / SIZE) }} onPage={(n) => move(() => setPage(n))} />
            </>
          ) : (
            <None>{show === 'waiting' ? 'No prayers need a look.' : 'No prayers here.'}</None>
          )
        }}
      </Load>
      <Ask q={q} onClose={() => setQ(null)} />
    </>
  )
}

function SpamSigns() {
  const found = useQuery({ queryKey: ['admin', 'prayers', 'spam'], queryFn: () => get<Signs>('spam-detection') })
  const [q, setQ] = useState<Question | null>(null)
  const can = useMay()('content_moderation:act')
  const counts = (of?: Record<string, number>) => Object.entries(of ?? {}).map(([k, value]) => ({ name: words(k), value })).sort((x, y) => y.value - x.value)
  return (
    <>
      <Load from={found} what="signs of spam">
        {({ stats = {}, topSpammers = [], flagReasons, patterns }) => (
          <div className={s.stack}>
            <dl className={a.facts} style={{ marginTop: 0 }}>
              <div>
                <dt>Look risky</dt>
                <dd>{whole(stats.highRiskCount ?? 0)}</dd>
              </div>
              <div>
                <dt>Flagged today</dt>
                <dd>{whole(stats.flaggedToday ?? 0)}</dd>
              </div>
              <div>
                <dt>People to watch</dt>
                <dd>{whole(stats.atRiskUsers ?? 0)}</dd>
              </div>
              <div>
                <dt>Blocked today</dt>
                <dd>{whole(stats.blockedToday ?? 0)}</dd>
              </div>
            </dl>
            <section>
              <h2>Flagged most in the last 30 days</h2>
              {topSpammers.length ? (
                <ul className={s.list}>
                  {topSpammers.map((p) => (
                    <li key={p.userId} className={s.item}>
                      <div>
                        <h3>
                          <Link href={`/admin/users/${p.userId}`}>{p.name || 'No name'}</Link>
                        </h3>
                        <p className={s.meta}>{plural(p.flagCount, 'flagged prayer')}</p>
                      </div>
                      {can && (<div className={s.acts}>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => setQ({ title: 'Stop them sending prayers?', text: 'For 30 days. They can still use the rest of the site.', label: 'Why?', least: 5, action: 'Stop them', danger: true, done: 'They can’t send prayers for 30 days', run: (reason) => apiClient.post(`/admin/prayers/users/${p.userId}/block-prayer`, { reason, durationDays: 30 }) })}
                        >
                          Stop for 30 days
                        </Button>
                        <Button size="sm" variant="secondary" onClick={() => setQ({ title: 'Let them send prayers again?', action: 'Let them', done: 'They can send prayers again', run: () => apiClient.delete(`/admin/prayers/users/${p.userId}/unblock-prayer`) })}>
                          Let them send again
                        </Button>
                      </div>)}
                    </li>
                  ))}
                </ul>
              ) : (
                <None>Nobody.</None>
              )}
            </section>
            <div className={s.two}>
              <section>
                <h2>Why prayers were flagged</h2>
                {counts(flagReasons).length ? <Lengths format={whole} rows={counts(flagReasons)} /> : <None>None flagged.</None>}
              </section>
              <section>
                <h2>What gave them away</h2>
                {counts(patterns).length ? <Lengths format={whole} rows={counts(patterns)} /> : <None>Nothing found.</None>}
              </section>
            </div>
          </div>
        )}
      </Load>
      <Ask q={q} onClose={() => setQ(null)} />
    </>
  )
}

function Numbers() {
  const [dateRange, setRange] = useState('week')
  const [busy, setBusy] = useState('')
  const found = useQuery({ queryKey: ['admin', 'prayers', 'numbers', dateRange], queryFn: () => get<Report>('compliance-report', { dateRange }) })
  const save = async (format: 'csv' | 'json') => {
    setBusy(format)
    try {
      const { data } = await apiClient.get('/admin/prayers/export', { params: { dateRange, format }, responseType: format === 'csv' ? 'blob' : 'json' })
      saveFile(`prayers-last-${dateRange}.${format}`, format === 'csv' ? data : JSON.stringify(data, null, 2), format === 'csv' ? 'text/csv' : 'application/json')
    } catch (e) {
      toast.error(getApiErrorMessage(e, 'The file didn’t download. Try again.'))
    } finally {
      setBusy('')
    }
  }
  return (
    <>
      <div className={s.filters}>
        <SelectField label="Show" value={dateRange} onChange={setRange} options={[['week', 'The last week'], ['month', 'The last month'], ['year', 'The last year']]} />
        <Button size="lg" variant="secondary" isLoading={busy === 'csv'} onClick={() => save('csv')}>
          Download spreadsheet
        </Button>
        <Button size="lg" variant="secondary" isLoading={busy === 'json'} onClick={() => save('json')}>
          Download as data
        </Button>
      </div>
      <Load from={found} what="prayer numbers">
        {({ total, byStatus = [], byType = [], compliance = {}, alerts = [] }) => (
          <div className={s.stack} style={{ marginTop: 44 }}>
            {alerts.map((x) => (
              <p key={x.message} className={s.note}>
                {x.message}
              </p>
            ))}
            <dl className={a.facts} style={{ marginTop: 0 }}>
              <div>
                <dt>Prayers sent</dt>
                <dd>{whole(total?.[0]?.count ?? 0)}</dd>
              </div>
              <div>
                <dt>Approved</dt>
                <dd>{Math.round(compliance.approvalRate ?? 0)}%</dd>
              </div>
              <div>
                <dt>Flagged</dt>
                <dd>{Math.round(compliance.flagRate ?? 0)}%</dd>
              </div>
              <div>
                <dt>Time to decide</dt>
                <dd>{plural(Math.round(compliance.avgResolutionTime ?? 0), 'hour')}</dd>
              </div>
            </dl>
            <div className={s.two}>
              <section>
                <h2>What happened to them</h2>
                {byStatus.length ? <Lengths format={whole} rows={byStatus.map((x) => ({ name: stateOf(x.status)[0], value: x.count }))} /> : <None>No prayers yet.</None>}
              </section>
              <section>
                <h2>How people prayed</h2>
                {byType.length ? <Lengths format={whole} rows={byType.map((x) => ({ name: x.type === 'meter' ? 'Tapped to pray' : words(x.type), value: x.count }))} /> : <None>No prayers yet.</None>}
              </section>
            </div>
          </div>
        )}
      </Load>
    </>
  )
}
