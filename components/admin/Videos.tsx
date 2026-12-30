'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { useAdminDo, useAdminRefresh } from '@/api/hooks/useAdmin'
import { when } from '@/components/studio/data'
import { Button } from '@/components/ui/Button'
import VideoPlayer from '@/components/videos/VideoPlayer'
import { videoService } from '@/services/videoService'
import { Ask, Load, None, Pager, Top, type Question } from './parts'
import { useMay } from './nav'
import s from './admin.module.css'

const SIZE = 10
const length = (n: number) => `${Math.floor(n / 60)}:${String(Math.round(n % 60)).padStart(2, '0')}`

export default function Videos() {
  const [page, setPage] = useState(1)
  const [q, setQ] = useState<Question | null>(null)
  const found = useQuery({ queryKey: ['admin', 'videos', page], queryFn: () => videoService.listPending({ page, limit: SIZE }) })
  const refresh = useAdminRefresh()
  const run = useAdminDo()
  const act = useMay()('content_moderation:act')
  return (
    <>
      <Top title="Videos">Watch each one before it goes on the site.</Top>
      <Load from={found} what="videos">
        {({ items, total }) =>
          items.length ? (
            <>
              <ul className={s.list}>
                {items.map((v) => {
                  const by = typeof v.owner_id === 'object' ? v.owner_id : null
                  return (
                    <li key={v._id} className={s.item}>
                      <div>
                        <h3>{v.title}</h3>
                        <p className={s.meta}>
                          <span>{by ? <Link href={`/admin/users/${by._id}`}>{by.display_name || by.username}</Link> : 'A member'}</span>
                          <span>{when(v.created_at)}</span>
                          {v.duration_s > 0 && <span>{length(v.duration_s)} long</span>}
                          {v.campaign_id && (
                            <Link href={`/campaigns/${v.campaign_id}`} target="_blank">
                              See the campaign
                            </Link>
                          )}
                        </p>
                        {v.description && <p className={s.words}>{v.description}</p>}
                        <div className={s.video}>
                          <VideoPlayer title={v.title} hlsUrl={v.hls_url} mp4Url={v.mp4_url} thumbnailUrl={v.thumbnail_url} width="100%" />
                        </div>
                      </div>
                      {act && (<div className={s.acts}>
                        <Button onClick={() => run(() => videoService.moderate(v._id, 'approve'), 'Video is on the site')}>Put it on the site</Button>
                        <Button variant="danger" onClick={() => setQ({ title: 'Turn this video down?', label: 'Why? The person who made it will see this.', least: 5, action: 'Turn down', danger: true, done: 'Turned down', run: (w) => videoService.moderate(v._id, 'reject', w).then(refresh) })}>
                          Turn down
                        </Button>
                      </div>)}
                    </li>
                  )
                })}
              </ul>
              <Pager of={{ page, limit: SIZE, total, totalPages: Math.ceil(total / SIZE) }} onPage={setPage} />
            </>
          ) : (
            <None>No videos are waiting.</None>
          )
        }
      </Load>
      <Ask q={q} onClose={() => setQ(null)} />
    </>
  )
}
