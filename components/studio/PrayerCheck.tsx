'use client'

import { useState } from 'react'
import { useMutation, useQueries, useQueryClient } from '@tanstack/react-query'
import { HandHeart } from 'lucide-react'
import { toast } from 'react-toastify'
import prayerService, { type Prayer } from '@/api/services/prayerService'
import a from '@/components/account/account.module.css'
import StatePage, { PageLoader } from '@/components/StatePage'
import { Button } from '@/components/ui/Button'
import { getApiErrorMessage } from '@/lib/api'
import { normalizeImageUrl } from '@/utils/imageUtils'
import { plural, useMine, when } from './data'
import { Refuse } from './Queues'
import s from './studio.module.css'

type Why = 'pending' | 'flagged' | 'reported'
type Row = { prayer: Prayer; why: Why; reasons: string[]; campaign: string }
const FILTERS: [Why | '', string][] = [
  ['', 'All'],
  ['pending', 'New'],
  ['reported', 'Reported'],
  ['flagged', 'Held back'],
]

/** Prayers waiting for a yes or no, from every campaign at once. */
export default function PrayerCheck() {
  const mine = useMine()
  const campaigns = (mine.data?.campaigns ?? []).filter((c) => c.status !== 'draft')
  const queues = useQueries({
    queries: campaigns.map((c) => ({ queryKey: ['prayers', 'moderation', 'mine', c.id], queryFn: () => prayerService.getCreatorModerationQueue(c.id), staleTime: 30_000, retry: 1 })),
    combine: (all) => {
      const seen = new Map<string, Row>()
      all.forEach((q, i) => {
        // A reported prayer can also be in another list; its reports matter most.
        for (const why of ['reported', 'flagged', 'pending'] as const)
          for (const item of q.data?.[why] ?? []) {
            if (!seen.has(item._id)) seen.set(item._id, { prayer: item, why, reasons: why === 'reported' ? (item.report_reasons ?? []) : [], campaign: campaigns[i].title })
          }
      })
      return { rows: [...seen.values()], loading: all.some((q) => q.isLoading), failed: all.filter((q) => q.isError).length }
    },
  })
  const [only, setOnly] = useState<Why | ''>('')
  const [gone, setGone] = useState<string[]>([])
  const [hiding, setHiding] = useState<Row | null>(null)
  const client = useQueryClient()
  const settle = (id: string) => {
    setGone((old) => [...old, id])
    setTimeout(() => void client.invalidateQueries({ queryKey: ['prayers'] }), 450)
  }
  const allow = useMutation({
    mutationFn: (id: string) => prayerService.approvePrayer(id),
    onSuccess: (_, id) => {
      toast.success('It’s on your campaign page now')
      settle(id)
    },
    onError: (e) => toast.error(getApiErrorMessage(e, 'That didn’t go through. Try again.')),
  })

  if (mine.isLoading || (queues.loading && queues.rows.length === 0)) return <PageLoader label="Gathering prayers" />
  if (mine.isError || (campaigns.length > 0 && queues.failed === campaigns.length))
    return (
      <StatePage sign={<HandHeart size={64} />} title="We couldn’t load the prayers" actions={<Button size="lg" onClick={() => (mine.isError ? mine.refetch() : client.invalidateQueries({ queryKey: ['prayers'] }))}>Try again</Button>}>
        Check your connection, then try again.
      </StatePage>
    )
  const rows = queues.rows.filter((r) => !only || r.why === only)
  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <header style={{ padding: '16px 0 32px' }}>
          <h1>Prayers to check</h1>
          <p className={a.lead}>New prayers wait here until you say they can appear on your campaign.</p>
        </header>
        <div className={s.pills} role="group" aria-label="Show">
          {FILTERS.map(([key, label]) => {
            const n = queues.rows.filter((r) => !key || r.why === key).length
            return (
              <button key={key} type="button" aria-pressed={only === key} onClick={() => setOnly(key)}>
                {label} {n > 0 && n}
              </button>
            )
          })}
        </div>
        {queues.failed > 0 && (
          <p className={a.problem} style={{ marginTop: 22 }}>
            Prayers from {plural(queues.failed, 'campaign')} didn’t load. Try again in a moment.
          </p>
        )}
        {rows.length === 0 ? (
          <div className={s.nothing}>
            <h2>All caught up</h2>
            <p>There’s nothing here that needs you.</p>
          </div>
        ) : (
          <ul className={s.slips}>
            {rows.map(({ prayer: p, why, reasons, campaign }) => (
              <li key={p._id} className={s.prayer} data-gone={gone.includes(p._id) || undefined}>
                <div>
                  <blockquote>
                    {p.type === 'text' && p.content}
                    {p.type === 'tap' && 'Sent a prayer, without words'}
                    {p.type === 'voice' && p.audio_url && <audio controls preload="none" src={normalizeImageUrl(p.audio_url) || p.audio_url} />}
                    {p.type === 'video' && p.video_url && <video controls preload="metadata" playsInline src={normalizeImageUrl(p.video_url) || p.video_url} />}
                  </blockquote>
                  <p>
                    {p.is_anonymous ? 'Someone who didn’t leave a name' : p.supporter_name || 'A supporter'}, {when(p.created_at)}, on {campaign}
                  </p>
                  {why !== 'pending' && (
                    <p className={s.reason}>
                      {why === 'reported' ? `Reported by ${plural(p.report_count || 1, 'person', 'people')}` : 'Held back automatically'}
                      {(reasons.length > 0 || p.flag_reason) && `: ${reasons.length ? reasons.join(', ') : p.flag_reason}`}
                    </p>
                  )}
                </div>
                <div className={s.slipActions}>
                  <Button isLoading={allow.isPending && allow.variables === p._id} onClick={() => allow.mutate(p._id)}>
                    {p.status === 'approved' ? 'Keep it' : 'Show it'}
                  </Button>
                  <Button variant="secondary" onClick={() => setHiding({ prayer: p, why, reasons, campaign })}>
                    Hide it
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      {hiding && (
        <Refuse
          title="Hide this prayer?"
          text="It won’t appear on your campaign."
          label="Reason (optional)"
          action="Hide it"
          onClose={() => setHiding(null)}
          run={(words) => prayerService.rejectPrayer(hiding.prayer._id, words || undefined)}
          onDone={() => {
            toast.success('Prayer hidden')
            settle(hiding.prayer._id)
          }}
        />
      )}
    </div>
  )
}
