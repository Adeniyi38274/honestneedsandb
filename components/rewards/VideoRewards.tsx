'use client'

import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import a from '@/components/account/account.module.css'
import { PageLoader } from '@/components/StatePage'
import { cents, when } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import { videoService, type VideoRewardRow } from '@/services/videoService'
import { useAuthStore } from '@/store/authStore'
import { channelName } from '@/utils/campaignFigures'
import { useVideoOffer } from '@/components/video/ShareVideo'
import Shell, { Failed, SignIn } from './Shell'

const STATE = { pending_verification: 'being checked', verified: 'approved', rejected: 'not approved' }

/** Credit earned by sharing community videos. */
export default function VideoRewards() {
  const { isAuthenticated: signedIn, user } = useAuthStore()
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ['videos', 'rewards', user?.id], queryFn: () => videoService.listMyRewards(100), enabled: signedIn, staleTime: 60_000 })
  const offer = useVideoOffer()
  const closed = offer.data?.open === false
  if (isError) return <Failed what="your video rewards" retry={refetch} />
  const sum = (status: VideoRewardRow['verification_status']) => (data ?? []).filter((r) => r.verification_status === status).reduce((n, r) => n + r.amount_cents, 0)
  return (
    <Shell title="Video rewards" lead={closed ? 'Credit for sharing videos isn’t running right now. Anything you’ve already earned is listed here.' : 'Share a community video on your main social account and you can earn credit. Each share is checked first.'}>
      {!signedIn ? (
        <SignIn>Log in to see what you’ve earned.</SignIn>
      ) : isLoading ? (
        <PageLoader label="Finding your rewards" />
      ) : !data?.length ? (
        <>
          <p className={a.lead}>{closed ? 'You haven’t earned any video credit.' : 'You haven’t shared a video yet.'}</p>
          <Button as="link" href="/videos" size="lg" variant="gold" style={{ marginTop: 22 }}>
            {closed ? 'Watch videos' : 'Watch and share'}
          </Button>
        </>
      ) : (
        <div className={st.stack}>
          <dl className={a.facts} style={{ marginTop: 0 }}>
            <div>
              <dt>Approved</dt>
              <dd>{cents(sum('verified'))}</dd>
            </div>
            <div>
              <dt>Being checked</dt>
              <dd>{cents(sum('pending_verification'))}</dd>
            </div>
          </dl>
          <section>
            <h2>Your video shares</h2>
            <ul className={a.rows}>
              {data.map((r) => {
                const v = r.video_id
                const id = typeof v === 'string' ? v : v?._id
                const title = (typeof v !== 'string' && v?.title) || 'A community video'
                return (
                  <li key={r._id} className={a.row}>
                    <span>
                      {id ? (
                        <Link className={a.link} href={`/videos/${id}`}>
                          {title}
                        </Link>
                      ) : (
                        title
                      )}
                      <small>
                        Shared on {channelName(r.platform)} {when(r.createdAt)}, {STATE[r.verification_status]}
                        {r.verification_status === 'rejected' && r.rejection_reason && `: ${r.rejection_reason}`}
                      </small>
                    </span>
                    <em style={r.verification_status === 'rejected' ? { textDecoration: 'line-through', color: '#4d5a52' } : undefined}>{cents(r.amount_cents)}</em>
                  </li>
                )
              })}
            </ul>
          </section>
        </div>
      )}
    </Shell>
  )
}
