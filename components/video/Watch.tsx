'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { ArrowLeft, BadgeCheck, CloudOff, Film, Flag, Hourglass, Share2, Trash2 } from 'lucide-react'
import a from '@/components/account/account.module.css'
import { TextField } from '@/components/account/Field'
import { Report } from '@/components/campaign/ReportCampaign'
import { Face, person } from '@/components/community/people'
import { useMember } from '@/components/community/Post'
import { Modal } from '@/components/Modal'
import StatePage, { PageLoader } from '@/components/StatePage'
import { plural, when } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import VideoPlayer from '@/components/videos/VideoPlayer'
import { videoService } from '@/services/videoService'
import { getApiErrorMessage } from '@/lib/api'
import { useAuthStore } from '@/store/authStore'
import ShareVideo, { useVideoOffer } from './ShareVideo'
import s from './video.module.css'

const gone = (e: unknown) => [400, 401, 404, 410].includes((e as { response?: { status?: number } })?.response?.status ?? 0)

/** One video, who made it, and a way to pass it on. */
export default function Watch({ id }: { id: string }) {
  const user = useAuthStore((state) => state.user)
  const asMember = useMember()
  const offer = useVideoOffer()
  const watched = useRef(false)
  const { data: video, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['videos', 'one', id, user?.id],
    queryFn: () => videoService.get(id),
    staleTime: 60_000,
    // A new upload takes a minute to get ready.
    refetchInterval: (q) => (['uploading', 'processing'].includes(q.state.data?.status ?? '') ? 15_000 : false),
  })
  const [open, setOpen] = useState<'share' | 'report' | 'remove' | null>(null)

  if (isLoading) return <PageLoader label="Loading the video" />
  if (isError && !gone(error))
    return (
      <StatePage sign={<CloudOff size={64} />} title="We couldn’t load this video" actions={<Button size="lg" onClick={() => refetch()}>Try again</Button>}>
        Check your connection, then try again.
      </StatePage>
    )
  if ((error as { response?: { status?: number } } | null)?.response?.status === 401)
    return (
      <StatePage sign={<Film size={64} />} title="This video is for members" actions={<Button as="link" href={`/login?redirect=${encodeURIComponent(`/videos/${id}`)}`} size="lg">Log in</Button>}>
        Log in to watch it.
      </StatePage>
    )
  if (!video || video.status === 'removed')
    return (
      <StatePage sign={<Film size={64} />} title="This video isn’t available" actions={<Button as="link" href="/videos" size="lg">See other videos</Button>}>
        It may have been taken down, or the link is wrong.
      </StatePage>
    )

  const by = person(video.owner_id)
  const mine = !!user && by.id === user.id
  const staff = user?.role === 'admin' && !mine
  const refused = video.status === 'rejected'
  const ready = !!(video.hls_url || video.mp4_url) && video.status === 'published'
  const facts = [when(video.published_at ?? video.created_at), video.view_count > 0 && plural(video.view_count, 'view'), video.share_count > 0 && plural(video.share_count, 'share')].filter(Boolean)
  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <Link href="/videos" className={st.back}>
          <ArrowLeft size={20} aria-hidden /> All videos
        </Link>
        <div className={s.player} style={{ marginTop: 16 }}>
          {ready ? (
            <VideoPlayer hlsUrl={video.hls_url} mp4Url={video.mp4_url} thumbnailUrl={video.thumbnail_url} title={video.title} onPlay={() => {
              if (watched.current) return
              watched.current = true
              videoService.count(video._id, 'view')
            }} />
          ) : refused ? (
            <div className={s.wait} role="status">
              <Film size={44} aria-hidden />
              <p>We couldn’t publish this video. {video.rejection_reason ? `The reason: ${video.rejection_reason}` : 'Contact support to find out why.'}</p>
            </div>
          ) : (
            <div className={s.wait} role="status">
              <Hourglass size={44} aria-hidden />
              <p>This video is still being checked and prepared. It will play here when it’s ready.</p>
            </div>
          )}
        </div>
        <div className={s.about}>
          <div>
            <h1>{video.title}</h1>
            <p className={a.lead}>{facts.join(', ')}</p>
            {video.description && <p className={s.words}>{video.description}</p>}
            {video.campaign_id && (
              <Button as="link" href={`/campaigns/${video.campaign_id}`} size="lg" style={{ marginTop: 26 }}>
                See the campaign
              </Button>
            )}
          </div>
          <aside className={s.side}>
            <div>
              <Face {...by} />
              <div>
                <strong>
                  {by.name}
                  {by.verified && <BadgeCheck size={19} aria-label="Verified" />}
                </strong>
                {video.is_veteran_content && <small>For veterans</small>}
              </div>
            </div>
            {ready && (
              <>
                <Button size="xl" variant="gold" icon={Share2} onClick={() => setOpen('share')}>
                  Share this video
                </Button>
                {offer.data?.open && (
                  <p>
                    You can earn credit when you post it publicly.{' '}
                    <Link className={a.link} href="/rewards/videos">
                      See your video rewards
                    </Link>
                  </p>
                )}
              </>
            )}
            {(mine || staff) && (
              <Button size="lg" variant="secondary" icon={Trash2} onClick={() => setOpen('remove')}>
                {mine ? 'Delete this video' : 'Take it down'}
              </Button>
            )}
            {!mine && ready && (
              <Button size="lg" variant="ghost" icon={Flag} onClick={() => asMember(() => setOpen('report'))}>
                Report this video
              </Button>
            )}
          </aside>
        </div>
      </div>
      {open === 'share' && <ShareVideo video={video} onClose={() => setOpen(null)} />}
      {open === 'remove' && <Remove id={video._id} staff={staff} onClose={() => setOpen(null)} />}
      <Report isOpen={open === 'report'} onClose={() => setOpen(null)} what="video" id={video._id} />
    </div>
  )
}

function Remove({ id, staff, onClose }: { id: string; staff: boolean; onClose: () => void }) {
  const router = useRouter()
  const qc = useQueryClient()
  const [why, setWhy] = useState('')
  const remove = useMutation({
    mutationFn: () => videoService.remove(id, staff ? { reason: why.trim() } : undefined),
    onSuccess: () => {
      toast.success(staff ? 'The video was taken down' : 'Your video was deleted')
      void qc.invalidateQueries({ queryKey: ['videos', 'list'] })
      void qc.invalidateQueries({ queryKey: ['videos', 'mine'] })
      router.push('/videos')
    },
    onError: (e) => toast.error(getApiErrorMessage(e, 'The video wasn’t deleted. Try again.')),
  })
  return (
    <Modal
      isOpen
      onClose={onClose}
      title={staff ? 'Take this video down?' : 'Delete this video?'}
      footer={
        <>
          <Button variant="secondary" size="lg" onClick={onClose}>
            Keep it
          </Button>
          <Button variant="danger" size="lg" disabled={staff && why.trim().length < 5} isLoading={remove.isPending} onClick={() => remove.mutate()}>
            {staff ? 'Take it down' : 'Delete video'}
          </Button>
        </>
      }
    >
      {staff ? <TextField label="Why? The person who made it will see this." rows={3} maxLength={500} value={why} onChange={(e) => setWhy(e.target.value)} /> : <p style={{ margin: 0, fontSize: 18 }}>It will be gone for good, and links to it will stop working.</p>}
    </Modal>
  )
}
