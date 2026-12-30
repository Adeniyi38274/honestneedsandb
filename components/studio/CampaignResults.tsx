'use client'

import type { CSSProperties } from 'react'
import Link from 'next/link'
import { ArrowLeft, CloudOff, Download, Pencil, Send } from 'lucide-react'
import { toast } from 'react-toastify'
import { useViralScore } from '@/api/hooks/useAdvancedAnalytics'
import { useCampaign, useCampaignAnalytics, usePublishCampaign } from '@/api/hooks/useCampaigns'
import { useCampaignConversionAnalytics } from '@/api/hooks/useConversionTracking'
import { usePrayerMetrics } from '@/api/hooks/usePrayers'
import { useQRAnalytics } from '@/api/hooks/useQRAnalytics'
import a from '@/components/account/account.module.css'
import { FlyerDownload } from '@/components/campaign/FlyerDownload'
import Tilt from '@/components/motion/Tilt'
import StatePage, { PageLoader } from '@/components/StatePage'
import { Button } from '@/components/ui/Button'
import { getApiErrorMessage } from '@/lib/api'
import { campaignMeters, campaignPhoto, channelName, needLabel } from '@/utils/campaignFigures'
import Bars, { Lengths } from './Bars'
import { cents, day, plural, STATUS, usePending, useRefunds, when, whole } from './data'
import Photo from './Photo'
import { Refunds, ToConfirm } from './Queues'
import { saveCsv } from './Reports'
import type { ShareConfig } from '@/utils/shareRewards'
import ShareSetup from './ShareSetup'
import s from './studio.module.css'

type Channel = { shares?: number; clicks?: number; conversions?: number }
const long = (at: string) => new Date(at).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })

/** One campaign: what came in, what needs an answer, and what brought people here. */
export default function CampaignResults({ id }: { id: string }) {
  const { data: c, isLoading, isError, refetch } = useCampaign(id)
  const stats = useCampaignAnalytics(id)
  const publish = usePublishCampaign()
  const ref = c ? [{ id, title: c.title }] : []
  const pending = usePending(ref)
  const refunds = useRefunds(ref)
  const conversions = useCampaignConversionAnalytics(id, !!c)
  const scans = useQRAnalytics(id)
  const prayers = usePrayerMetrics(id, !!c?.prayer_config?.enabled)
  const viral = useViralScore(c && c.status !== 'draft' ? id : undefined)

  if (isLoading) return <PageLoader label="Adding up the results" />
  if (isError || !c)
    return (
      <StatePage
        sign={<CloudOff />}
        title="We couldn’t load this campaign"
        actions={
          <>
            <Button size="lg" onClick={() => refetch()}>
              Try again
            </Button>
            <Button as="link" size="lg" variant="secondary" href="/dashboard/campaigns">
              Your campaigns
            </Button>
          </>
        }
      >
        It may have been deleted, or the connection dropped.
      </StatePage>
    )

  const d = stats.data
  const meters = campaignMeters(c)
  const byDay = [...(d?.donationsByDate ?? [])].sort((x, y) => x.date.localeCompare(y.date))
  const flow = conversions.data?.data as { total_shares?: number; total_clicks?: number; total_conversions?: number; by_channel?: Record<string, Channel> } | undefined
  const shares = flow?.total_shares ?? d?.totalShares ?? 0
  const visits = flow?.total_clicks ?? 0
  const gifts = flow?.total_conversions ?? 0
  const channels = Object.entries(d?.sharesByChannel ?? {})
    .filter(([, n]) => n > 0)
    .sort((x, y) => y[1] - x[1])
  const places = Object.entries(scans.data?.scansByLocation ?? {}).sort((x, y) => y[1] - x[1])
  const average = d?.financial?.averageDonation ?? (d as { averageDonation?: number } | undefined)?.averageDonation ?? 0
  const sharing = c.campaign_type === 'sharing'
  const waiting = pending.rows.length + refunds.rows.length

  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <Link href="/dashboard/campaigns" className={s.back}>
          <ArrowLeft size={20} aria-hidden /> Your campaigns
        </Link>
        <header className={s.cover}>
          <div>
            <p className={s.status} data-status={c.status}>
              {STATUS[c.status] ?? c.status}
            </p>
            <h1>{c.title}</h1>
            {meters.map((m) => (
              <div key={m.key} className={s.meter}>
                <p>
                  <strong>{m.now}</strong> of {m.goal} {m.label}
                </p>
                <div className={a.bar}>
                  <i style={{ '--to': `${m.percent}%` } as CSSProperties} />
                </div>
              </div>
            ))}
            <div className={a.buttons} style={{ marginTop: 30 }}>
              {c.status === 'draft' && (
                <Button
                  size="lg"
                  variant="gold"
                  icon={Send}
                  isLoading={publish.isPending}
                  onClick={() =>
                    publish.mutate(id, {
                      onSuccess: () => {
                        toast.success('Your campaign is live')
                        void refetch()
                      },
                      onError: (e) => toast.error(getApiErrorMessage(e, 'It didn’t publish. Try again.')),
                    })
                  }
                >
                  Publish
                </Button>
              )}
              <Button as="link" size="lg" variant={c.status === 'draft' ? 'secondary' : 'primary'} href={`/campaigns/${id}`}>
                See the campaign
              </Button>
              <Button as="link" size="lg" variant="secondary" icon={Pencil} href={`/dashboard/campaigns/${id}/edit`}>
                Edit
              </Button>
            </div>
          </div>
          <Tilt max={12}>
            <div className={s.coverPhoto}>
              <Photo src={campaignPhoto(c) || undefined} title={c.title} />
            </div>
          </Tilt>
        </header>

        <div className={s.stack}>
          {waiting > 0 && (
            <section className={s.waiting}>
              {pending.rows.length > 0 && (
                <>
                  <h2>Did these arrive?</h2>
                  <p>Check your payment accounts, then say yes or no. A gift only counts once you’ve confirmed it.</p>
                  <ToConfirm rows={pending.rows} showCampaign={false} />
                </>
              )}
              {refunds.rows.length > 0 && (
                <>
                  <h2>Refunds to answer</h2>
                  <Refunds rows={refunds.rows} showCampaign={false} />
                </>
              )}
            </section>
          )}

          <section>
            <div className={s.headRow}>
              <h2>Donations</h2>
              <Button
                variant="secondary"
                icon={Download}
                disabled={byDay.length === 0}
                onClick={() => saveCsv(`${c.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-donations.csv`, [['Date', 'Donations', 'Amount ($)'], ...byDay.map((x) => [x.date, x.count, x.amount / 100])])}
              >
                Save as a spreadsheet
              </Button>
            </div>
            {stats.isError ? (
              <p className={s.none}>We couldn’t load the numbers. Try again in a moment.</p>
            ) : (
              <>
                <Bars name="Donations each day" format={cents} empty={stats.isLoading ? 'Adding up the donations' : 'No donations yet. The first ones usually come from people you know, so start by sharing it with them.'} bars={byDay.slice(-60).map((x) => ({ label: day(x.date), full: long(x.date), value: x.amount }))} />
                <dl className={a.facts}>
                  <div>
                    <dt>Gifts</dt>
                    <dd>{whole(d?.totalDonations ?? 0)}</dd>
                  </div>
                  <div>
                    <dt>People who gave</dt>
                    <dd>{whole(d?.uniqueDonors ?? 0)}</dd>
                  </div>
                  <div>
                    <dt>Average gift</dt>
                    <dd>{average ? cents(Math.round(average)) : 'None yet'}</dd>
                  </div>
                </dl>
              </>
            )}
          </section>

          <section>
            <h2>Sharing</h2>
            {shares === 0 && visits === 0 ? (
              <p className={s.none}>Nobody has shared this yet. When they do, you’ll see how many visits and gifts each share brings.</p>
            ) : (
              <>
                <ol className={s.path}>
                  <li>
                    <strong>{whole(shares)}</strong> {shares === 1 ? 'share' : 'shares'}
                  </li>
                  <li>
                    <strong>{whole(visits)}</strong> {visits === 1 ? 'visit' : 'visits'} from them
                  </li>
                  <li>
                    <strong>{whole(gifts)}</strong> {gifts === 1 ? 'gift' : 'gifts'} from those visits
                  </li>
                </ol>
                {gifts > 0 && visits >= gifts && <p className={a.lead}>About 1 in {Math.max(1, Math.round(visits / gifts))} visits from a share led to a gift.</p>}
                {channels.length > 0 && (
                  <Lengths
                    format={(n) => plural(n, 'share')}
                    rows={channels.map(([name, n]) => {
                      const by = flow?.by_channel?.[name]
                      return { name: channelName(name), value: n, note: by ? `${plural(by.clicks ?? 0, 'visit')}, ${plural(by.conversions ?? 0, 'gift')}` : undefined }
                    })}
                  />
                )}
              </>
            )}
          </section>

          {sharing && <ShareSetup campaignId={id} config={c.share_config as ShareConfig | undefined} />}

          {c.status !== 'draft' && (
            <section>
              <h2>On paper</h2>
              <p className={a.lead}>
                {scans.data?.totalScans ? `The code has been scanned ${plural(scans.data.totalScans, 'time')}, ${whole(scans.data.scansThisWeek)} of them this week.` : 'Put one up nearby, and you’ll see here how often its code is scanned.'}
                {scans.data?.lastScannedAt && ` The last scan was ${when(scans.data.lastScannedAt)}.`}
              </p>
              <div style={{ marginTop: 30 }}>
                <FlyerDownload campaignId={id} campaignTitle={c.title} campaignDescription={c.description} creatorName={c.creator_name} category={needLabel(c.need_type)} />
              </div>
              {places.length > 0 && <Lengths format={(n) => plural(n, 'scan')} rows={places.slice(0, 6).map(([name, value]) => ({ name, value }))} />}
            </section>
          )}

          {c.prayer_config?.enabled && (
            <section>
              <div className={s.headRow}>
                <h2>Prayers</h2>
                <Link className={a.link} href="/moderation/prayers">
                  Check new prayers
                </Link>
              </div>
              <dl className={a.facts}>
                <div>
                  <dt>Prayers so far</dt>
                  <dd>{whole(prayers.data?.total_prayers ?? 0)}</dd>
                </div>
                <div>
                  <dt>Today</dt>
                  <dd>{whole(prayers.data?.prayers_today ?? 0)}</dd>
                </div>
                <div>
                  <dt>Members praying</dt>
                  <dd>{whole(prayers.data?.unique_supporters ?? 0)}</dd>
                </div>
              </dl>
            </section>
          )}

          {viral.data && (
            <section className={a.split}>
              <div>
                <h2>How easily it spreads</h2>
                <p className={a.lead}>An estimate out of 100, based on your photo, video and how people have shared it.</p>
                <div className={a.score} style={{ marginTop: 34 }}>
                  <strong>{Math.round(viral.data.viral_score)}</strong>
                </div>
              </div>
              <div>
                {viral.data.recommendations?.length > 0 && (
                  <>
                    <h3>What would help</h3>
                    <ul className={a.rows}>
                      {viral.data.recommendations.slice(0, 4).map((r) => (
                        <li key={r} className={s.tip}>
                          {r}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                <p style={{ marginTop: 22 }}>
                  <Link className={a.link} href={`/ai/${id}`}>
                    Get advice on this campaign
                  </Link>
                </p>
              </div>
            </section>
          )}

        </div>
      </div>
    </div>
  )
}
