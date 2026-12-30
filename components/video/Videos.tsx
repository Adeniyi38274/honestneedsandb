'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { CloudOff, Film, Play, Upload } from 'lucide-react'
import a from '@/components/account/account.module.css'
import { person } from '@/components/community/people'
import { useScrollProgress } from '@/components/landing/useScrollProgress'
import StatePage, { PageLoader } from '@/components/StatePage'
import { plural, when } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import { videoService, type Video } from '@/services/videoService'
import { useAuthStore } from '@/store/authStore'
import { normalizeImageUrl } from '@/utils/imageUtils'
import s from './video.module.css'

export const clock = (sec: number) => {
  const n = Number.isFinite(sec) ? Math.max(0, Math.round(sec)) : 0
  const two = (x: number) => String(x).padStart(2, '0')
  return n >= 3600 ? `${Math.floor(n / 3600)}:${two(Math.floor((n % 3600) / 60))}:${two(n % 60)}` : `${Math.floor(n / 60)}:${two(n % 60)}`
}

/** Videos from members. The newest one fills a screen at the top. */
export default function Videos() {
  const signedIn = useAuthStore((state) => state.isAuthenticated)
  const me = useAuthStore((state) => state.user?.id)
  const [show, setShow] = useState<'all' | 'vets' | 'mine'>('all')
  const vets = show === 'vets'
  const mine = useQuery({ queryKey: ['videos', 'mine', me], queryFn: videoService.mine, enabled: signedIn && show === 'mine' })
  const { data, isLoading, isError, refetch, isPlaceholderData, hasNextPage, fetchNextPage, isFetchingNextPage } = useInfiniteQuery({
    queryKey: ['videos', 'list', vets, signedIn],
    queryFn: ({ pageParam }) => videoService.list({ cursor: pageParam, limit: 19, ...(vets && { isVeteran: true }) }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.next_cursor ?? undefined,
    staleTime: 60_000,
    placeholderData: (before) => before,
  })
  const [first, ...rest] = data?.pages.flatMap((p) => p.items) ?? []
  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <header className={s.lead}>
          <div>
            <h1 data-words="">Videos</h1>
            <p className={a.lead}>Members show what help looks like where they live.</p>
            <div className={a.buttons} style={{ marginTop: 28 }}>
              <Button as="link" href="/videos/upload" size="xl" variant="gold" icon={Upload}>
                Upload a video
              </Button>
            </div>
          </div>
          {first && <Stage video={first} />}
        </header>
        {isLoading ? (
          <PageLoader label="Loading videos" />
        ) : isError && !data ? (
          <StatePage sign={<CloudOff size={64} />} title="We couldn’t load the videos" actions={<Button size="lg" onClick={() => refetch()}>Try again</Button>}>
            Check your connection, then try again.
          </StatePage>
        ) : (
          <section>
            <div className={st.headRow}>
              <h2>{show === 'mine' ? 'Your videos' : vets ? 'From and for veterans' : first ? 'More to watch' : 'Nothing here yet'}</h2>
              <div className={st.pills}>
                {(
                  [
                    ['all', 'All videos'],
                    ['vets', 'Veterans'],
                    ...(signedIn ? [['mine', 'Yours'] as const] : []),
                  ] as const
                ).map(([id, name]) => (
                  <button key={id} type="button" aria-pressed={show === id} onClick={() => setShow(id)}>
                    {name}
                  </button>
                ))}
              </div>
            </div>
            {show === 'mine' ? (
              mine.isLoading ? (
                <PageLoader label="Finding your videos" />
              ) : mine.isError ? (
                <p className={st.none}>We couldn’t load your videos. Refresh the page to try again.</p>
              ) : !mine.data?.length ? (
                <p className={st.none}>You haven’t uploaded a video yet.</p>
              ) : (
                <ul className={s.grid}>
                  {mine.data.map((v) => (
                    <Card key={v._id} v={v} own />
                  ))}
                </ul>
              )
            ) : rest.length > 0 ? (
              <ul className={s.grid} data-stale={isPlaceholderData || undefined}>
                {rest.map((v) => (
                  <Card key={v._id} v={v} />
                ))}
              </ul>
            ) : (
              <p className={st.none}>{first ? 'That’s the only one so far. Yours could be next.' : vets ? 'There are no veteran videos yet.' : 'Nobody has uploaded a video yet. Yours could be the first.'}</p>
            )}
            {show !== 'mine' && hasNextPage && (
              <div className={st.pages}>
                <Button variant="secondary" size="lg" isLoading={isFetchingNextPage} onClick={() => fetchNextPage()}>
                  Show more videos
                </Button>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  )
}

const WHERE: Record<Video['status'], string> = { uploading: 'Being prepared', processing: 'Being checked', published: 'Live', rejected: 'Not published', removed: 'Taken down' }

function Card({ v, own }: { v: Video; own?: boolean }) {
  return (
    <li>
      <Link href={`/videos/${v._id}`}>
        <span className={s.thumb}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {v.thumbnail_url ? <img src={normalizeImageUrl(v.thumbnail_url) || v.thumbnail_url} alt="" loading="lazy" /> : <Film size={54} aria-hidden />}
          {v.duration_s > 0 && <span className={s.length}>{clock(v.duration_s)}</span>}
        </span>
        <h3>{v.title}</h3>
        <p>
          {own ? WHERE[v.status] : person(v.owner_id).name}, {when(v.published_at ?? v.created_at)}
          {v.view_count > 0 && `, ${plural(v.view_count, 'view')}`}
        </p>
      </Link>
    </li>
  )
}

function Stage({ video }: { video: Video }) {
  const ref = useRef<HTMLDivElement>(null)
  useScrollProgress(ref, (p) => ref.current?.style.setProperty('--p', p.toFixed(3)), { start: (h) => h * 0.72, end: (h) => h * 0.62, calm: 1 })
  return (
    <div ref={ref} className={s.stage}>
      <Link href={`/videos/${video._id}`} className={s.screen}>
        <span className={s.glass}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {video.thumbnail_url && <img src={normalizeImageUrl(video.thumbnail_url) || video.thumbnail_url} alt="" />}
          <span className={s.caption}>
            <span>
              <strong>{video.title}</strong>
              <small>
                {person(video.owner_id).name}
                {video.duration_s > 0 && `, ${clock(video.duration_s)}`}
              </small>
            </span>
            <span className={s.play}>
              <Play size={26} fill="currentColor" aria-hidden />
            </span>
          </span>
        </span>
      </Link>
    </div>
  )
}
