'use client'

import Link from 'next/link'
import { useRef, useState } from 'react'
import { Check, CloudOff, Link2, Share2 } from 'lucide-react'
import { toast } from 'react-toastify'
import { useSupporterConversionAnalytics } from '@/api/hooks/useConversionTracking'
import { useMyShares } from '@/api/hooks/useMyShareAnalytics'
import { useSharerEarnings } from '@/api/hooks/useSharerEarnings'
import a from '@/components/account/account.module.css'
import g from '@/components/give/give.module.css'
import { useScrollProgress } from '@/components/landing/useScrollProgress'
import StatePage, { PageLoader } from '@/components/StatePage'
import { Lengths } from '@/components/studio/Bars'
import { Pages } from '@/components/studio/Boosts'
import { cents, plural, when, whole } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import { channelName } from '@/utils/campaignFigures'
import s from './shares.module.css'

const PER_PAGE = 20
const NAMED: Record<string, string> = { copy: 'Copied link', link: 'Link', native: 'Phone share menu' }
const placeName = (channel: string) => NAMED[channel] ?? channelName(channel)

function CopyLink({ campaignId, code }: { campaignId: string; code: string }) {
  const [done, setDone] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/campaigns/${campaignId}?ref=${encodeURIComponent(code)}`)
      setDone(true)
      setTimeout(() => setDone(false), 2500)
    } catch {
      toast.error('Your browser blocked copying. Open the campaign and use Share there.')
    }
  }
  return (
    <Button variant="secondary" size="sm" icon={done ? Check : Link2} onClick={copy}>
      {done ? 'Copied' : 'Copy link'}
    </Button>
  )
}

/** Shares at the centre, the people who looked and gave spreading out from them. */
function Ripples() {
  const box = useRef<HTMLDivElement>(null)
  useScrollProgress(box, (p) => box.current?.style.setProperty('--p', p.toFixed(3)), { start: (h) => h * 0.75, end: (h) => h * 0.1, calm: 0.5 })
  return (
    <div ref={box} className={s.scene} aria-hidden="true">
      <div className={s.pond}>
        {[0, 1, 2].map((i) => (
          <div key={i} className={s.ring} style={{ '--i': i } as React.CSSProperties}>
            {[1, 2, 3, 4, 5].map((z) => (
              <i key={z} style={{ '--z': z } as React.CSSProperties} />
            ))}
            <b />
          </div>
        ))}
      </div>
    </div>
  )
}

/** Every link someone has shared, and what came of it. */
export default function Shares() {
  const [page, setPage] = useState(1)
  const list = useMyShares(page, PER_PAGE)
  const earned = useSharerEarnings()
  const { data: reach } = useSupporterConversionAnalytics()

  if (list.isLoading) return <PageLoader label="Finding your shares" />
  if (list.isError && !list.data)
    return (
      <StatePage sign={<CloudOff size={64} />} title="We couldn’t load your shares" actions={<Button size="lg" onClick={() => list.refetch()}>Try again</Button>}>
        Check your connection, then try again.
      </StatePage>
    )
  const shares = list.data?.shares ?? []
  const total = list.data?.total ?? shares.length
  if (total === 0)
    return (
      <StatePage sign={<Share2 size={64} />} title="You haven’t shared yet" actions={<Button as="link" href="/campaigns" size="xl" variant="gold">Find a campaign to share</Button>}>
        Sharing puts a campaign in front of people who can help. Some campaigns pay a reward when someone gives through your link.
      </StatePage>
    )
  const r = reach?.data
  const looked = r?.total_clicks ?? 0
  const gave = r?.total_conversions ?? 0
  const e = earned.data
  const places = Object.entries(r?.by_channel ?? {})
    .map(([name, c]) => ({ name: placeName(name), value: c.share_count }))
    .filter((p) => p.value > 0)
    .sort((x, y) => y.value - x.value)
  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <header className={g.lead}>
          <div>
            <h1 data-words="">{looked > 0 ? `Your links brought ${plural(looked, 'visit')}` : `You’ve shared ${plural(total, 'time')}`}</h1>
            <p className={a.lead}>
              {gave > 0
                ? `${plural(gave, 'person', 'people')} went on to give.`
                : looked > 0
                  ? 'Nobody has given through them yet. A few words about why you care can make the difference.'
                  : 'When someone opens one of your links, you’ll see it here.'}
            </p>
            <div className={a.buttons} style={{ marginTop: 30 }}>
              <Button as="link" href="/campaigns" size="xl" variant="gold">
                Share another
              </Button>
              <Button as="link" href="/shares/leaderboard" size="xl" variant="secondary">
                Who shares most
              </Button>
            </div>
          </div>
          <Ripples />
        </header>

        <div className={st.stack}>
          <section>
            <div className={st.headRow}>
              <h2>What you’ve earned</h2>
              {(e?.available_cents ?? 0) >= 500 && (
                <Button as="link" href="/dashboard/share-rewards" size="lg" variant="gold">
                  Ask to be paid
                </Button>
              )}
            </div>
            {earned.isError ? (
              <p className={st.none}>
                We couldn’t load your earnings.{' '}
                <button type="button" className={a.link} onClick={() => earned.refetch()}>
                  Try again
                </button>
              </p>
            ) : (
              e && (
                <dl className={a.facts}>
                  <div>
                    <dt>Ready to ask for</dt>
                    <dd>{cents(e.available_cents)}</dd>
                  </div>
                  {e.pending_cents > 0 && (
                    <div>
                      <dt>On hold while gifts are checked</dt>
                      <dd>{cents(e.pending_cents)}</dd>
                    </div>
                  )}
                  {e.reserved_cents > 0 && (
                    <div>
                      <dt>Asked for</dt>
                      <dd>{cents(e.reserved_cents)}</dd>
                    </div>
                  )}
                  <div>
                    <dt>Earned in all</dt>
                    <dd>{cents(e.total_earned_cents)}</dd>
                  </div>
                </dl>
              )
            )}
          </section>

          {places.length > 1 && (
            <section>
              <h2>Where you share</h2>
              <Lengths rows={places} format={whole} />
            </section>
          )}

          <section>
            <h2>Your links</h2>
            <ul className={s.shares}>
              {shares.map((x) => (
                <li key={x.shareId} data-rise="">
                  <div>
                    {x.campaignId ? <Link href={`/campaigns/${x.campaignId}`}>{x.campaignTitle || 'A campaign'}</Link> : 'A campaign that’s gone'}
                    <small>
                      {[placeName(x.channel), when(x.createdAt), x.clicks > 0 && plural(x.clicks, 'visit')].filter(Boolean).join(', ')}
                    </small>
                  </div>
                  <strong>
                    {x.reward_amount > 0 && (
                      <>
                        {cents(x.reward_amount)}
                        <small>earned</small>
                      </>
                    )}
                  </strong>
                  {x.campaignId && x.referralCode && <CopyLink campaignId={x.campaignId} code={x.referralCode} />}
                </li>
              ))}
            </ul>
            {total > PER_PAGE && <Pages page={page} pages={Math.ceil(total / PER_PAGE)} onPage={setPage} />}
          </section>
        </div>
      </div>
    </div>
  )
}
